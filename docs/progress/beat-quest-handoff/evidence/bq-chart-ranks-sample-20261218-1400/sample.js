'use strict';
// 一曲・一技の手触り比較専用。ゲームの関数も元の曲も差し替えない。
const {E,tech,control,current,stat,printRows,assert}=require('./measure');
const {readFileSync,writeFileSync}=require('node:fs'),p=require('node:path'), vm=require('node:vm');
const legacy=current(tech,3),sec=legacy.section,b=sec.beatMs,t0=sec.startMs+2*b,end=sec.endMs-b;
const patterns=[
 [1,1,2,1,2,1,2,2,1,2,1,2,2,1,2,2,1],
 [1,2,2,1,2,2,2,3,1,2,2,1,2,2,2,2,1],
 [2,2,3,2,2,2,3,2,2,3,2,2,3,2,2,2,1],
 [2,3,3,2,3,3,2,3,2,3,3,3,2,3,3,3,1],
 [3,3,4,3,3,4,3,3,4,3,4,3,4,3,3,4,1]
];
function make(rank){
 const notes=[],arr=patterns[rank-1],last=[-1e6,-1e6],air=[false,false];
 let hand=0;
 arr.forEach((n,k)=>{
   let times=n===1?[0]:n===2?[0,.5]:n===3?((k%2)?[0,.25,.5]:[0,.5,.75]):[0,.25,.5,.75];
   const chord=rank>=2 && n===2 && [1,9].includes(k);
   if(chord) times=[0,0];
   times.forEach((frac,i)=>{
     const timeMs=Math.round(t0+(k+frac)*b), h=(hand++)%2;
     const sky=rank>=3 && ((k===6||k===7)||(rank>=4 && (k===12 || k===13))||(rank===5 && k===3));
     assert.ok(timeMs-last[h]>=95 && (sky===air[h] || timeMs-last[h]>=160),'手の間隔または空中切替: '+[rank,k,h,timeMs-last[h]]);
     const lane=(rank===1?(k>>2)%2:(k+i+Math.floor(k/4))%3)+3*h;
     let note={type:'TAP',timeMs,lane,subLane:2*lane,subLaneWidth:2};
     if(rank>=2 && !sky && !chord && i===0 && (k===4||k===12||(rank>2&&k===8))){ const subLane=h?7:2; Object.assign(note,{type:'FLICK',flickDir:h?'right':'left',subLane,subLaneWidth:3,lane:Math.floor((subLane+1)/2)}); }
     if(sky)note.skyHeight=1;last[h]=timeMs;air[h]=sky;notes.push(note);
   });
 });
 const fx=rank<=2?[]:rank===3?E.makeFx({...tech,habit:'sure',rank:1},sec,1,false,1):rank===4?E.makeFx({...tech,rank:1},sec,1,false,1):E.makeFx({...tech,rank:5},sec,5,false,2);
 const bare={...legacy,notes,fx,totalNotes:notes.length};return [bare,E.fx(bare)];
}
// 公式検査のスクロール物差しの関数を一字も変えず、実際の譜面の5条件へ適用する。
const checker=readFileSync(p.join(process.env.BQ_ROOT||__dirname,'tools/mode/beat-quest-turn-check.js'),'utf8');
const official=checker.slice(checker.indexOf('  const RULE = { travel:'),checker.indexOf('  let judged = 0; const fxBad = [];'));
const judge=vm.runInNewContext(official+'\njudge',{X:{C:E.chart,W:E.fx,S:E.song,rhythmScrollSet:E.scrollSet,rhythmScrollPos:E.scrollPos,rhythmScrollEarlyTouches:E.early,PROBE:E.probe}});
const rows=[],out=[];let pri=0;
const prior=Array.from({length:5},(_,i)=>JSON.stringify(E.song(control(i+1),{songId:'sheriruth'},3,false,'EXPERT').chart));
for(let rank=1;rank<=5;rank++){
 const [bare,c]=make(rank),a=stat(bare),same=new Map();
 assert.equal(a.n,bare.totalNotes);assert.ok(a.n>pri);pri=a.n;
 c.notes.forEach(n=>{assert.ok(n.timeMs>=Math.floor(t0)&&n.timeMs<=end);const k=same.get(n.timeMs)||new Set();assert.ok(!k.has(n.lane<3));k.add(n.lane<3);same.set(n.timeMs,k);});
 assert.ok(c.notes.every((n,i)=>!i||n.timeMs>=c.notes[i-1].timeMs));
 const errors=judge(c,b,sec.startMs-2500,sec.endMs); assert.deepEqual(Array.from(errors),[],'段'+rank);
 if(rank<3){assert.equal(a.sky,0);assert.equal(bare.fx.length,0);}
 if(rank===5){assert.ok(a.n>46&&a.fx.backHold);}
 rows.push({rank,...a});out.push({rank,chart:c});
}
assert.deepEqual(prior,Array.from({length:5},(_,i)=>JSON.stringify(E.song(control(i+1),{songId:'sheriruth'},3,false,'EXPERT').chart)));
// 判定のダミーを成績と取り違えない。上の結果は演奏記録や実機テストではない。
printRows(rows);console.log('5/5: 公式スクロール物差し・同時押しと手の間隔・空中移行・時刻/音密度・未変更の旧譜面の一致');
if(process.argv.includes('--export'))writeFileSync(p.join(__dirname,'chart-sample.json'),JSON.stringify({songId:'sheriruth',techId:tech.id,atMs:Math.round(sec.startMs-400),note:'選択して試すための案。得点・保存・ランキングにはつながない。',charts:out}));
