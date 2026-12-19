'use strict';
// node check-elements.cjs <baseline checkout> <patched checkout>
const fs=require('node:fs'), path=require('node:path'), Module=require('node:module'), assert=require('node:assert/strict');
const [oldRoot,newRoot]=process.argv.slice(2).map(x=>path.resolve(x));
function open(root){
 const file=path.join(oldRoot,'tools/mode/beat-quest-measure.js');
 let s=fs.readFileSync(file,'utf8');
 s=s.replace("const part = (name) => read('src/parts/' + name + '.jsx');",
  "const part = (name) => require('fs').readFileSync(require('path').join("+JSON.stringify(root)+", 'monster-hero/src/parts', name+'.jsx'),'utf8');");
 s=s.replace("'({ BEAT_QUEST_DEFAULT_PARTY,","'({ beatQuestFoeTechNow, beatQuestElAtkMul, beatQuestElTakeMul, beatQuestTechElOf, BEAT_QUEST_DEFAULT_PARTY,");
 const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(s,file);return m.exports;
}
const [before,after]=[open(oldRoot),open(newRoot)];
const parts=['water','fire','wind','earth','light','dark',''];
let cases=0;
for(const a of parts)for(const d of parts)for(const exposed of [false,true]){
 for(const k of ['beatQuestElAtkMul','beatQuestElTakeMul']){
  assert.equal(before.Q[k](a,d,exposed),after.Q[k](a,d,exposed)); cases++;
 }
}
function check(M,allyEl,foeEl,direction) {
 const q=M.Q, episode=71, ch=8, tier=2, rank=q.beatQuestRankDropLo(ch);
 const {party,equip}=M.prepare({field:M.fieldOf(episode),lv:38,tier:rank,plus:Math.floor(q.beatQuestWeaponPlusMax(rank)/2),rarity:'N',armor:'r'+rank});
 const boss=q.beatQuestStoryBossOf(episode);
 const foes=q.beatQuestRunPlan({party,boss,seed:820});
 const st=q.beatQuestTurnStart({party,boss:foes[2],tier,equip,progression:true});
 st.run={story:episode,ch,step:2,foes,seed:820};st.round=2;
 st.members.forEach(m=>m.el=allyEl);st.foe.el=foeEl;
 const who=direction==='attack'?'ally':'foe';
 st.queue=[{who,i:0},{who:who==='ally'?'foe':'ally',i:1}];st.over=null;
 const own=q.beatQuestOwnTechs(st.members[0].sp).find(t=>!q.beatQuestSupportOf(t)&&q.beatQuestTechCost(t)<=st.members[0].guts);
 const action=q.beatQuestTurnApply(st,.8,who==='ally'?own.id:null);
 const event=action.log.find(x=>x.k===who);
 assert(event && event.v>0);
 return event.v;
}
const results={};
for(const direction of ['attack','defend']){
 const pairs=direction==='attack'?[['water','wind'],['water','fire'],['water','earth']]:[['earth','fire'],['wind','fire'],['water','fire']];
 const a=pairs.map(x=>check(before,...x,direction)), b=pairs.map(x=>check(after,...x,direction));
 assert.deepEqual(a,b);assert(a[1]>a[0]&&a[2]<a[0]);results[direction]={neutral:a[0],advantagedAttacker:a[1],disadvantagedAttacker:a[2]};
}
console.log(JSON.stringify({pass:true,elementMultiplierChecks:cases,elementExamples:results}));
