// Run from the game root. Only the real turn and prediction functions execute; the memo slots are simulated.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const parts='monster-hero/src/parts/',base=read(parts+'39-beat-quest-battle.jsx');
const patch=read(__dirname+'/prediction.patch');
let trial=base;
for(const chunk of patch.split(/^@@ [^\n]+\n/m).slice(1)){
  const lines=chunk.slice(0,-1).split('\n');
  const without=c=>lines.filter(s=>s[0]!==c).map(s=>s.slice(1)).join('\n');
  const old=without('+'),next=without('-');
  assert.equal(trial.split(old).length,2);
  trial=trial.replace(old,()=>next);
}
const cut=(s,a,b)=>{
  const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j);
};
const actual=cut(base,'const beatQuestTry =','// ── 叩いている途中');
assert.equal(cut(trial,'const beatQuestTry =','// ── 叩いている途中'),actual);
const allTech=read('monster-hero/data/assistant-masmon-techs.js');
const exp=read(parts+'39-beat-quest.jsx').match(/^const beatQuestAdventureBaseExp = [^\n]+;/m)[0];
const turn=read(parts+'39-beat-quest-turn.jsx');
function create(s){
  const after=s===trial;
  const fields=after?'nextFoe':'beatQuestPredictFoe(b)';
  const live=after?'fp':'beatQuestPredictFoe(b)';
  if(after){
    assert(s.includes('<BeatQuestBattleView b={b} pred={pred} fp={nextFoe} panel='));
    assert(s.includes('<BeatQuestBattleView b={b} pred={pred} fp={fp} live'));
    assert(s.includes('const BeatQuestBattleView = ({ b, pred, fp, live,'));
  }else assert(cut(s,'const BeatQuestBattleView =','const foeEl =').includes('const fp = beatQuestPredictFoe(b);'));
  const panel=cut(s.slice(s.indexOf('const BeatQuestBattle =')),'  const techs = mem ?', '  // 防ぐ番に選べる支援');
  const playback=cut(s.slice(s.indexOf('const BeatQuestPlayBack =')),'  const b = st && st.battle;','  return (');
  const counters={copies:0,bytes:0};
  let slots=[],ix=0;
  const ctx=vm.createContext({RHYTHM_LANE_COUNT:6,ALL_PLAYER_MONSTERS:{Mocchi:{baseGuts:140},Tiger:{baseGuts:110},Pixie:{baseGuts:170}},
    beatQuestMemberStats:m=>({sp:m.sp,lv:12,atk:14,hp:100}),useBeatQuestWideView:()=>false,
    JSON:{parse:JSON.parse,stringify(value){
      const str=JSON.stringify(value);
      if(value&&value.members&&value.foe&&value.log){counters.copies++;counters.bytes+=Buffer.byteLength(str)}
      return str;
    }},
    React:{useMemo(fn,deps){
      const idx=ix++,prev=slots[idx];
      if(prev&&prev.deps.length===deps.length&&prev.deps.every((v,k)=>Object.is(v,deps[k])))return prev.value;
      const value=fn();slots[idx]={deps,value};return value;
    }}});
  vm.runInContext([allTech,exp,turn,actual,`
    const panel=(b,pick)=>{
      const now=beatQuestTurnNow(b);
      const mem=now&&now.who==='ally'?b.members[now.i]:null;
      ${panel}
      return {pred,fp,view:${fields}};
    };
    const play=(st,quest)=>{
      ${playback}
      return {pred,heroes,view:${live}};
    };
    this.api={panel,play,start:beatQuestTurnStart,advance:beatQuestTurnApply,bosses:BEAT_QUEST_TURN_BOSSES};
  `].join('\n'),ctx);
  return {...ctx.api,measure(kind,inputs){
    slots=[];counters.bytes=0;counters.copies=0;
    const display=inputs.map(args=>{ix=0;return ctx.api[kind](...args)});
    return {display:JSON.parse(JSON.stringify(display)),cost:{...counters}};
  }};
}
const before=create(base),after=create(trial);
let cases=0;
function compare(kind,inputs,show){
  const snapshot=JSON.stringify(inputs);
  const a=before.measure(kind,inputs),z=after.measure(kind,inputs);
  assert.deepEqual(z.display,a.display);
  assert.equal(JSON.stringify(inputs),snapshot);
  assert(z.cost.copies<=a.cost.copies);cases+=inputs.length;
  if(show)console.log(show,'renders',inputs.length,'simulations',a.cost.copies,'->',z.cost.copies,'serialized B',a.cost.bytes,'->',z.cost.bytes);
}
const party={members:['Mocchi','Tiger','Pixie'].map(sp=>({sp,exp:0}))};
const N=before.bosses.length;
for(let k=0;k<N*5;k++){
  const first=before.start({party,boss:before.bosses[k%N],tier:Math.floor(k/N)+1});
  if(k%2===0)first.run={story:1,seed:k,step:0};
  const b={...first,queue:[{who:'ally',i:0},{who:'foe',i:0}]};
  const enemy={...b,queue:[{who:'foe',i:0}]};
  const next={...b,round:2,queue:[{who:'ally',i:1}]};
  const done={...next,over:'win',queue:[]};
  const rep=(n,args)=>Array.from({length:n},()=>args);
  const allyPlay=[{battle:b},{foe:false,techId:b.members[0].techs[0]}],foePlay=[{battle:enemy},{foe:true}];
  if(!k)assert(allyPlay[1].techId&&before.measure('panel',[[enemy,0]]).display[0].fp);
  compare('panel',rep(3,[b,0]),!k&&'ally panel');
  compare('panel',rep(3,[enemy,0]),!k&&'enemy panel');
  compare('play',rep(3,allyPlay),!k&&'ally playback');
  compare('play',rep(3,foePlay),!k&&'enemy playback');
  compare('panel',[[b,0],[b,1],[b,b.members[0].techs.length],[b,0],[enemy,0],[next,0],[done,0],[first,0]]);
  compare('play',[[null,{}],allyPlay,[{battle:b},{foe:false,techId:b.members[0].techs[1]}],foePlay,[{battle:next},{foe:false,techId:next.members[1].techs[0]}],[{battle:done},{}]]);
  let live=first;
  const run=[];
  for(let i=0;!live.over&&i<12;i++){
    const now=live.queue[0],id=now.who==='ally'?live.members[now.i].techs[0]:null;
    run.push([live,0],[live,0]);
    const nextState=before.advance(live,{rate:.85,base:.85,crit:false,marv:.5},id);
    assert.notStrictEqual(nextState,live);live=nextState;
  }
  compare('panel',run,!k&&'real turn sequence');
}
console.log('OK:',N,'bosses x 5 tiers,',cases,'synthetic renders. Same predictions, targets and input state.');
if(process.argv.includes('--checks')){
  const path=require('node:path');
  const fakeFs={readdirSync:fs.readdirSync,readFileSync:(file,encoding)=>file===path.resolve(parts+'39-beat-quest-battle.jsx')&&encoding==='utf8'?trial:fs.readFileSync(file,encoding)};
  for(const check of ['beat-quest-turn-button-check','beat-quest-critical-check','beat-quest-tech-choice-check']){
    const file=path.resolve('tools/mode/'+check+'.js');
    let code=0;
    vm.runInNewContext(read(file),{
      __dirname:path.dirname(file),process:{exit:n=>{code=n}},console:{log:(...args)=>{if(String(args[0]).startsWith('NG'))console.log(...args)}},
      require:key=>key==='fs'||key==='node:fs'?fakeFs:require(key)
    },{filename:file});
    assert.equal(code,0);console.log('OK:',check);
  }
}
