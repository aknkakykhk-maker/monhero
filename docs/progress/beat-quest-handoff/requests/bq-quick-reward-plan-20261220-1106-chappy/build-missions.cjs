'use strict';
// Regenerate stage-missions.js from canonical main rather than re-specifying the calendars/transition rules.
// A closed-over snapshot mark replaces the live module's mutable missionRenewMark (never change it).
const fs=require('fs'),cp=require('child_process'),path=require('path'), pin='7cd365384c19a5ce04fce1b69aa2861641372e1c';
module.exports=repo=>{
 const file='monster-hero/src/parts/17-release-changelog-login-missions.jsx';
 const s=cp.execFileSync('git',['-C',repo,'show',pin+':'+file],{encoding:'utf8',maxBuffer:60e6});
 const parser=require(require.resolve('@babel/parser',{paths:[path.join(repo,'tools'),__dirname]}));
 const names=['missionInSwitch','missionWithComplete','missionDailyDefinitions','missionWeeklyDefinitions','missionMonthlyDefinitions','normalizeMissions','missionDefsAt','reconcileMonthlyMissionCompletions'];
 const defs=parser.parse(s,{sourceType:'script',plugins:['jsx']}).program.body.filter(n=>n.type==='VariableDeclaration'&&names.includes(n.declarations[0]?.id?.name));
 if(defs.length!==names.length)throw Error('missing pinned mission definitions');
 return "'use strict';\n// GENERATED from "+file+" @ "+pin+"; compare build-missions.cjs.\nconst stageBqQuickMissionsV1=(prior,mark,now,count)=>{\nconst missionRenewMark=normalizeMissionRenewMark(mark);\n"+
 defs.map(o=>s.slice(o.start,o.end)).join('\n')+"\nlet state=prior;for(let i=0;i<count;i++){const next=normalizeMissions(state,now); next.daily.quickClears=(Number(next.daily.quickClears)||0)+1; next.weekly.quickClears=(Number(next.weekly.quickClears)||0)+1;state=reconcileMonthlyMissionCompletions(next,now);} return state;\n};\n";
};
if(require.main===module)fs.writeFileSync(path.join(__dirname,'stage-missions.js'),module.exports(path.resolve(process.argv[2])));
