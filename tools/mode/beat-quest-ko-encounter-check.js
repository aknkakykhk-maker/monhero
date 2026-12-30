// 撃つ直前の敵ライフは表示専用。保存に追加せず、超過ダメージ・続く週ボス・再開時に誤表示しない。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const source = n => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/', n + '.jsx'),'utf8');
const turn = source('39-beat-quest-turn'), battle = source('39-beat-quest-battle'), vanish = source('39-beat-quest-vanish');
const defs = (src, name) => src.split('\n').find(l=>l.startsWith('const '+name+' =')) || assert.fail(name);
const ctx = vm.createContext({ BEAT_QUEST_TURN_BOSSES:[{id:'weekly'}] });
vm.runInContext([defs(turn,'beatQuestFoeIsBoss'),defs(turn,'beatQuestBossTimed'),defs(turn,'beatQuestBossOverkill'),defs(battle,'beatQuestSceneKey'),defs(vanish,'beatQuestFoeGone'),
  vanish.slice(vanish.indexOf('let beatQuestFoeHitView'),vanish.indexOf('const BQ_FOE_TAIL_CSS')),
  'this.record=beatQuestFoeRemember;this.pick=beatQuestFoeFinishOf;'].join('\n'),ctx);
const make=(hp,k,v,extra={})=>({foe:{name:'テスト',hp,hpMax:340,kind:'boss'},run:{story:3,seed:7,step:0},log:[{k,v}],over:hp===0?'win':null,...extra});
const read=(b)=>{const z=ctx.pick(b,b.log.at(-1));return z&&JSON.parse(JSON.stringify(z));};
for(const k of ['ally','ex']){const before=make(27,k,0),after=make(0,k,999),saved=JSON.stringify([before,after]);
  assert.equal(read(after),null,'再読込だけで演出を作らない');ctx.record(before,after);assert.deepEqual(read(after),{before:27,after:0,max:340,ko:true});assert.equal(JSON.stringify([before,after]),saved,'保存値に触れない');
  assert.equal(read({...after,run:{...after.run,nextPhase:2}}),null,'次の姿へ進む敵は撃破しない');
  assert.equal(read({...after,run:{...after.run,story:0},bossId:'weekly'}),null,'今週のボスの追い打ちは従来のまま');
  assert.equal(read({...after,log:[after.log[0],after.log[0]]}),null,'古い場面を再生しない');ctx.record(after,after);
}
const from=make(243,'ex',0),to=make(173,'ex',70);ctx.record(from,to);assert.deepEqual(read(to),{before:243,after:173,max:340,ko:false});
for(const k of ['foe','rest','buff'])assert.equal(ctx.pick(to,{k,v:70}),null);
ctx.record(to,make(200,'ex',0));assert.equal(read(to),null,'支援・回復で前の攻撃を引き継がない');
console.log('OK: 未記録の再開、通常/EXの過剰ダメージ、手の一致、週ボス、姿替え、非致死・支援、保存不変');

// 遠征の並びそのものを変えず、次に出す絵・出会いを短くする条件だけを渡す。
vm.runInContext(defs(source('39-beat-quest-cut'),'beatQuestCutNextFoe')+';this.foe=beatQuestCutNextFoe;',ctx);
const run={step:0,story:3,firstClear:true,foes:[{name:'一番手'},{name:'二番手'},{name:'山場',kind:'boss'}]};
const next=(r,over='win')=>ctx.foe({run:r,over}), keep=JSON.stringify(run);
assert.equal(next(run).name,'二番手');assert.equal(next(run).cutStep,1);assert.equal(next(run).cutRetry,false);
assert.equal(next({...run,step:1}).name,'山場');assert.equal(next({...run,step:1}).kind,'boss');
assert.equal(next({...run,firstClear:false}).cutRetry,true);assert.equal(next({...run,replayPlan:[1]}).cutRetry,true);
assert.equal(next({...run,nextPhase:2}).name,'一番手');assert.equal(next({...run,nextPhase:2}).cutRetry,true);
assert.equal(next({...run,train:true}).cutStory,0);assert.equal(next({...run,ended:true}),null);
assert.equal(next(run,'lose'),null);assert.equal(JSON.stringify(run),keep);
console.log('OK: 次の手下・山場・再挑戦・姿替え・修行・戦闘終了の出会い');
