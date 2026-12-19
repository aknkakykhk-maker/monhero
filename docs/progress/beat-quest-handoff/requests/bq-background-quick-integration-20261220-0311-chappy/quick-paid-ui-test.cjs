'use strict';
const F=require('node:fs'),P=require('node:path'),V=require('node:vm'),A=require('node:assert/strict'),B=require('@babel/core'),R=require('@babel/preset-react');
const root=process.argv[2]||'.', source=F.readFileSync(P.join(root,'monster-hero/src/parts/80-screen-rhythm-quest.jsx'),'utf8');
const a=source.indexOf('const BeatQuestQuickPaidNote'),b=source.indexOf('const BeatQuestRunResult',a);
A(a>=0&&b>a,'needs isolated result label');
const compiled=B.transformSync(source.substring(a,b),{presets:[[R,{runtime:'classic'}]],babelrc:false,configFile:false}).code;
const run=(enabled, battle,last)=>{
 const c=V.createContext({ ...(enabled===undefined?{}:{BEAT_QUEST_BG_QUICK_RELEASE:enabled}),battle,last,React:{createElement:(tag,props,...kids)=>({tag,props,kids})}});
 return V.runInContext(compiled+'\nBeatQuestQuickPaidNote({battle,last})',c);
};
const story={over:'win',run:{story:9,ended:true}},train={over:'win',run:{train:'field',ended:true}},paid={won:true,quickAwardedLoops:1};
for(const flag of [undefined,false]) A.equal(run(flag,story,paid),null);
for(const bad of [null,{}, {won:true},{won:false,quickAwardedLoops:1},{won:true,quickAwardedLoops:0},{won:true,quickAwardedLoops:-1},{won:true,quickAwardedLoops:1.3},{won:true,quickAwardedLoops:'1'},{won:true,quickAwardedLoops:Infinity}]) A.equal(run(true,story,bad),null);
for(const battle of [null,{over:'lose',run:story.run},{over:'win',run:{ended:true}},{over:'time',run:{ended:true,story:9}},{over:'win',run:{story:9,ended:false}}])A.equal(run(true,battle,paid),null);
for(const battle of [story,train]){const r=run(true,battle,paid);A(r.props['data-beat-quest-quick-paid']);A.equal(r.kids.join(''),'裏クイック 1周分を受け取りました');}
console.log('PASS 18: no reward message on noncommitted, feature off, ineligible, pending or failure; one only for verified story/training payout.');
