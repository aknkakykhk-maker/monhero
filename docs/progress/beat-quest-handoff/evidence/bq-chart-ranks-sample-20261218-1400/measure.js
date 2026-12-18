'use strict';
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.BQ_ROOT||__dirname,ctx=vm.createContext({console,performance,Date});for(const f of ['monster-hero/data/rhythm-mode.js','monster-hero/data/assistant-masmon-techs.js','monster-hero/src/parts/39-beat-quest-turn.jsx'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx);
const E=vm.runInContext('({chart:beatQuestTechChart, song:beatQuestTechSong, released:RHYTHM_SONGS.find(s=>s.songId==="sheriruth"),techs:ASSISTANT_MASMON_TECHS.species.Mocchi,stars:beatQuestTechStars,score:beatQuestRateOf,scrollSet:rhythmScrollSet,scrollPos:rhythmScrollPos,early:rhythmScrollEarlyTouches,probe:RHYTHM_SCROLL_FX_PROBE_TRAVEL,makeFx:beatQuestTechFx,fx:beatQuestWithFx,rng:beatQuestRng,grid:BEAT_QUEST_SONG_GRID.sheriruth})',ctx);
const song='sheriruth';const ids=['sk-0400','sk-0406','sk-0407','sk-0410','sk-0416'];const techs=ids.map(id=>E.techs.find(t=>t.id===id));const tech=techs[0];
const control=r=>({...tech,rank:r});const current=(t,tier)=>E.chart(t,song,tier,false);const fmt=(n,k=2)=>+n.toFixed(k);
function stat(ch){
 const a=[...ch.notes].sort((a,b)=>a.timeMs-b.timeMs||a.lane-b.lane), tm=ch.section.endMs-ch.section.startMs, starts=new Map(), tags={};
 for(const n of a){starts.set(n.timeMs,1+(starts.get(n.timeMs)||0));tags[n.type]=(tags[n.type]||0)+1;}
 const fx={};for(const f of ch.fx||[])fx[f.kind]=(fx[f.kind]||0)+1;
 const first=a[0]?.timeMs||0,last=Math.max(0,...a.map(n=>n.endTimeMs||n.timeMs));let peak=0;
 for(let i=0,j=0;i<a.length;i++){while(j<a.length&&a[j].timeMs-a[i].timeMs<1000)j++;peak=Math.max(peak,j-i);}
 return {n:a.length,sec:fmt(tm/1000,3),span:fmt((last-first)/1000,3),nps:fmt(a.length/(tm/1000)),peak,sky:a.filter(n=>n.skyHeight).length,dual:[...starts.values()].filter(k=>k===2).length,tags,fx};
}
function refStats(c,d){const ch=E.released.difficulties[d],s=c.section;return stat({section:s,notes:ch.notes.filter(n=>n.timeMs>=s.startMs&&n.timeMs<s.endMs)});}
function printRows(rows){console.table(rows.map(r=>({...r,tags:JSON.stringify(r.tags),fx:JSON.stringify(r.fx)})));}
if (require.main === module) { console.log('実測: 攻撃側・戦闘難易度EXPERT・同じ技と同じ区間で技ランクだけ変更');const controlRows=[];for(let r=1;r<=5;r++){const t=control(r);controlRows.push({rank:r,name:t.name,...stat(current(t,3))});}printRows(controlRows);
console.log('実在5技・同じ曲・同じ戦闘段3');printRows(techs.map(t=>({rank:t.rank,name:t.name,...stat(current(t,3))})));
console.log('通常曲の同区間');printRows(['EXPERT','MASTER'].map(d=>({d,...refStats(current(tech,3),d)})));
console.log('区間',current(tech,3).section);
}
module.exports={E,tech,techs,current,stat,control,printRows,refStats,assert};
