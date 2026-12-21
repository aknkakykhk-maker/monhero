'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const {createModel,canonicalize,fixedRef}=require('./score-module.cjs');
const root=p.resolve(process.argv[2]||'/tmp/scroll-review/data'),M=createModel(root),rootRT=M.L.loadRuntimeSongs();
function permute(ns,seed){
 const out=ns.slice(),m=new Map();for (let i=0;i<ns.length;i++){if(!m.has(ns[i].timeMs))m.set(ns[i].timeMs,[]);m.get(ns[i].timeMs).push(i);}
 function rand(n){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)%n;}
 for(const is of m.values())for (let i=is.length-1;i>0;i--){const j=rand(i+1);[out[is[i]],out[is[j]]]=[out[is[j]],out[is[i]]];}return out;
}
const ds=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
let charts=0,changes=0,ties=0,permutations=0,scoreV3=0,scoreV4=0;
for(const id of rootRT.RHYTHM_DEMO_SONG_IDS){
 const s=rootRT.RHYTHM_SONGS.find(r=>r.songId===id);
 for(const d of ds){
  const c=d==='HELL'?rootRT.RHYTHM_HELL_CHARTS[id]:s.difficulties[d];const orig=c.notes.slice();const canon=canonicalize(c),hash=digest(canon.notes);
  if(c!==canon)changes++;if(new Set(orig.map(n=>n.timeMs)).size!==orig.length)ties++;
  for(let i=1;i<=5;i++){const q={...c,notes:permute(orig,i*83531)};a.equal(digest(canonicalize(q).notes),hash,id+'/'+d+'/'+i);permutations++;}
  const q={...c,notes:permute(orig,0xc43bb)},ticks=rootRT.chartTickList(id,c,d);
  const shape=[{songId:id,difficulty:d,ticks,hellModel:'v3'},...(d==='HELL'&&M.L.chartHasSky(c)?[{songId:id,difficulty:d,ticks,hellModel:'v4'}]:[])];
  for(const s of shape){const A=M.score(c,s),B=M.score(q,s);a.equal(A.level,B.level,id+'/'+d);a.equal(A.exact,B.exact,id+'/'+d);
   if(s.hellModel==='v4')scoreV4++;else scoreV3++;
  }
  a.equal(c.notes.length,orig.length);for(let j=0;j<orig.length;j++){a.strictEqual(c.notes[j],orig[j]);}
  charts++;
 }
}
const n=(t,sub,skyHeight=0)=>Object.freeze({timeMs:t,type:'TAP',subLane:sub,subLaneWidth:2,skyHeight});
const fixture=Object.freeze({notes:Object.freeze([n(7,10),n(7,2,1),n(7,2),n(8,5)])});
const f=canonicalize(fixture);
a.deepEqual(f.notes.map(n=>[n.timeMs,n.subLane,n.skyHeight]),[[7,2,0],[7,2,1],[7,10,0],[8,5,0]]);
a.strictEqual(canonicalize({notes:[n(7,0),n(8,10)]}).notes[0].timeMs,7);
const only=Object.freeze({notes:Object.freeze([n(2,1),n(9,0)])});a.strictEqual(canonicalize(only),only);
console.log(JSON.stringify({fixedRef,charts,ties,changes,permutations,exactScorePairs:{display:scoreV3,HELLv4:scoreV4},frozenAndNeighborTests:true}));
