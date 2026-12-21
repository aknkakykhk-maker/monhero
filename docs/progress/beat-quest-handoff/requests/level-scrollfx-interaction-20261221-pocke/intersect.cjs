'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const {L,H,cap,all,root,mode,out,gcalc,calc}=require('./base.cjs');
const deref=require('node:module').createRequire(mode+'/rhythm-hell-level.js');
const module2={exports:{}};
let hell=fs.readFileSync(mode+'/rhythm-hell-level.js','utf8');
for(const [from,to] of [
 ['notes.length<L.LEVEL_MIN_NOTES||!L.chartHasSky(chart)','notes.length<L.LEVEL_MIN_NOTES'],
 ['rows.push({timeMs:t,hand:a.hand,f});','rows.push({timeMs:t,hand:a.hand,f,note:a.n});']]){
  assert.equal(hell.split(from).length,2);hell=hell.replace(from,to);
}
Function('require','module','__dirname','__filename',hell.replace(/^#![^\n]*\n/,'') )(deref,module2,mode,mode+'/rhythm-hell-level.js');
const E=module2.exports, HR=deref('./rhythm-chart-hand-rules.js');
const runtime=fs.readFileSync(root+'/monster-hero/data/rhythm-mode.js','utf8');
const settings=fs.readFileSync(root+'/monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx','utf8');
const s=settings.indexOf('const rhythmMirrorNote ='),e=settings.indexOf('// 曲をいくつかの区間に分けて',s);
assert.ok(s>=0&&e>s);
const M=vm.runInNewContext(runtime+'\n'+settings.slice(s,e)+'\n;rhythmTransformChart;',{});
const mirror=c=>M(c,{mirror:true,assist:false});
const num=x=>Math.round(x*1e9)/1e9, unit=x=>cap(x,0,1);
const snap=n=>Object.fromEntries(Object.entries(n).map(([k,v])=>[(k), ['lane','subLane','subLaneWidth'].includes(k)&&Number.isFinite(v)?num(v):v]));
function canonical(c){
 const notes=c.notes.map(n=>{let z=snap(n);for(const k of ['slidePoints','holdPoints'])if(Array.isArray(n[k]))z[k]=n[k].map(snap);return z});
 const k=n=>[n.type,n.subLaneWidth,n.lane,n.subLane,n.endTimeMs,n.endFlick,n.scrollGroup,JSON.stringify(n.slidePoints),JSON.stringify(n.holdPoints)].join('|');
 return {...c,notes:notes.sort((a,b)=>a.timeMs-b.timeMs||num(HR.centerAt(a,a.timeMs))-num(HR.centerAt(b,b.timeMs))||HR.levelAt(a,a.timeMs)-HR.levelAt(b,b.timeMs)||k(a).localeCompare(k(b)))};
}
function operation(f,hell){
 // 一つの頭に加算するのは最大の要因1つ。HAND v4は現実の運指を断定しない。
 const channels={
  chord:unit(Math.max(f.chord/.6,f.chordSplit*.8)),
  move:unit(Math.max(f.handMove/1.5,f.handJack)*.8),
  held:unit(f.oneHand*(.42+.40*unit(Math.max(f.handMove/1.5,f.oneHandFar/3,f.heldMoving)))),
  sky:hell?unit(Math.max(f.switchFast,f.chordSplit*.85)):0,
  heldSky:hell?unit(f.oneHand*Math.max(f.switchFast,f.heldSplit*(.60+.35*unit(f.handMove/1.5)))):0,
 };
 if(f.blocked)return [0,'blocked'];
 return Object.entries(channels).map(([k,v])=>[v,k]).sort((a,b)=>b[0]-a[0])[0];
}
function combineRows(points){const perTime=new Map();for(const [t,g,h,tag] of points){const z=g*h;if(z>0&&z>(perTime.get(t)?.z||0))perTime.set(t,{z,g,h,tag,t});}return [...perTime.values()].sort((a,b)=>a.t-b.t);}
function agg(rows,last){let max=0,s=0,n=0,at=0;for(let t=0;t<=last;t+=1000){const v=Math.min(1,rows.filter(x=>x.t>=t&&x.t<t+4000).reduce((r,x)=>r+x.z,0)/8);s+=v;n++;if(v>max){max=v;at=t;}}return {I:.7*max+.3*s/n,peak:max,mean:s/n,at};}
const no=(pts,last=5000)=>agg(combineRows(pts),last).I;
assert.equal(no([[1000,0,1,'held']]),0);
assert.equal(no([[1000,.8,0,'rest']]),0);
assert.equal(no([[1000,.8,0,'rest'],[1000,0,1,'held']]),0);
assert.equal(no([[1000,.8,0,'rest'],[4000,0,1,'held']]),0);
assert.ok(no([[1000,.8,.9,'held']])>no([[1000,.8,.3,'move']]));
assert.equal(no([[1000,.8,.9,'held'],[1000,.8,.9,'held']]),no([[1000,.8,.9,'held']]));
assert.equal(operation({blocked:1,chord:.6,handMove:1.5},true)[0],0);
function one(c,id,d,beat){
 c=canonical(c);
 const fx=gcalc(c,id,d,beat);if(fx.errors?.length||!fx.head)return {...agg([],0),fx,rows:[],blocked:0,affected:0,count:0};
 const ex=E.extract(c);assert.ok(ex);
 const inputs=[],isHell=d==='HELL',counts={};let blocked=0,affected=0;
 for(const row of ex.rows){if(row.event)continue;const g=fx.head.get(row.note)||0;if(!g)continue;affected++;
  const [h,tag]=operation(row.f,isHell);
  if(tag==='blocked')blocked++;
  // No opponent held-start or automatic tick becomes an extra head.
  inputs.push([row.note.timeMs,g,h,tag]);
  if(h)counts[tag]=(counts[tag]||0)+1;
 }
 const rows=combineRows(inputs);
 return {...agg(rows,Math.max(...c.notes.map(n=>n.timeMs))),rows,fx,blocked,affected,count:rows.length,counts};
}
const oldRows=[];
for(const id of all.RHYTHM_DEMO_SONG_IDS){
 const song=all.RHYTHM_SONGS.find(x=>x.songId===id);
 for(const d of ['MASTER','HELL']){
  const c=d==='MASTER'?song.difficulties[d]:all.RHYTHM_HELL_CHARTS[id],orig=JSON.stringify(c);
  const a=calc(song,d,c), yes=c.scrollChanges?.length>0;
  const beat=yes?JSON.parse(fs.readFileSync(mode+'/authoring/'+id.replace(/_/g,'-')+'-v3-audio.json')).timing.beatMs:null;
  const zero={I:0,peak:0,at:0,blocked:0,affected:0,count:0,rows:[],counts:{}};
  let x=zero,y=zero;
  if(yes){x=one(c,id,d,beat);y=one(mirror(c),id,d,beat);
   assert.ok(Math.abs(x.fx.G-a.G)<5.01e-7&&Math.abs(y.fx.G-a.G)<5.01e-7,id+'/'+d);
   const reversed=one({...c,notes:c.notes.slice().reverse()},id,d,beat);
   assert.equal(reversed.I,x.I,id+'/'+d+' order');
   assert.equal(one(mirror(mirror(c)),id,d,beat).I,x.I,id+'/'+d+' mirror');
  }
  assert.equal(JSON.stringify(c),orig);
  const I=(x.I+y.I)/2, fixed=a.fixed||(id==='three_y_three_s'&&d==='HELL'?'固定意図（LAMIA相当）':'');
  const v4=d==='HELL'&&L.chartHasSky(c);
  // The original baseline A internally computes S and C before rounding; the imported CSV is not used in this step.
  const ticks=all.chartTickList(id,c,d);
  const S=v4?H.speedOf(c,L.WORK_V3,ticks,L.TICK_WORK,undefined,{songId:id}):L.LEVEL_SCALE*L.chartLevel(c,{formula:d==='HELL'?'v3':L.levelFormulaFor(id),ticks,songId:id,difficulty:d}).strain.raw/10;
  const C=v4?H.coordOf(H.perNote(H.extract(c))):0, f=L.DIFFICULTY_LEVEL_FACTOR[d];
  const G=yes?x.fx.G:0, formula=k=>(v4?H.combine(S+4*G+k*I,C):S+4*G+k*I)*f, p=Math.round(formula(0));
  assert.equal(+formula(0).toFixed(6),a.raw_A);
  const cand=k=>fixed?a.shown:cap(a.shown+a.direct_A+Math.round(formula(k))-p,L.LEVEL_MIN,L.LEVEL_MAX);
  oldRows.push({song_id:id,title:a.title,difficulty:d,display:a.shown,asIsA:a.proposal_A,fxA:fixed?a.shown:a.proposal_A,native_fx_times:a.affected_heads,fx_heads:x.affected,combo_times:x.count,combo_mirror_times:y.count,combo_index:I,peak_start_ms:x.peak?x.at:'',peak_mirror_start_ms:y.peak?y.at:'',blocked_fx_heads:x.blocked,dominant_chord:x.counts?.chord??0,dominant_move:x.counts?.move??0,dominant_held:x.counts?.held??0,dominant_sky:x.counts?.sky??0,dominant_held_sky:x.counts?.heldSky??0,raw_extra_1:formula(1)-formula(0),raw_extra_2:formula(2)-formula(0),raw_extra_3:formula(3)-formula(0),proposed1:cand(1),proposed2:cand(2),proposed3:cand(3),fixed,gate:a.gate});
 }
}
const grouped=Map.groupBy(oldRows,r=>r.song_id);
for(const pair of grouped.values()){
 const [m,h]=pair;for(const k of [1,2,3]){const key='proposed'+k;if(m[key]>m.display)m[key]=Math.min(m[key],Math.max(m.display,h[key]-Math.min(1,Math.max(0,h.display-m.display))));}
}
assert.equal(oldRows.length,230);
assert.equal(oldRows.filter(x=>x.gate.startsWith('FXなし')).length,206);
assert.ok(oldRows.filter(x=>x.gate.startsWith('FXなし')).every(x=>x.combo_index===0&&x.display===x.proposed3));
assert.ok(oldRows.every(x=>x.combo_index>=0&&x.combo_index<=1&&x.proposed3>=x.proposed2&&x.proposed2>=x.proposed1&&x.proposed1>=x.fxA));
const keys=Object.keys(oldRows[0]), csv=x=>'"'+String(typeof x==='number'?+x.toFixed(6):x).replaceAll('"','""')+'"';
fs.writeFileSync(path.join(out,'master-hell-230.csv'),keys.join(',')+'\n'+oldRows.map(r=>keys.map(k=>csv(r[k])).join(',')).join('\n')+'\n');
for(const d of ['MASTER','HELL']){
 const a=oldRows.filter(r=>r.difficulty===d);
 console.log(JSON.stringify({d,fx:a.filter(x=>!x.gate.startsWith('FXなし')).length,index:a.filter(x=>x.combo_index>0).length,A:a.filter(x=>x.fxA>x.display).length,positive:[1,2,3].map(k=>a.filter(x=>x['proposed'+k]>x.fxA).length),shown:[1,2,3].map(k=>a.filter(x=>x['proposed'+k]>x.display).length),top:a.filter(x=>x.combo_index>0).sort((a,b)=>b.combo_index-a.combo_index).map(x=>[x.title,x.display,x.fxA,x.proposed1,x.proposed2,x.proposed3,+x.raw_extra_2.toFixed(3),+x.combo_index.toFixed(4),x.combo_times,x.fx_heads,x.peak_start_ms,x.dominant_held_sky,x.fixed])}));
}
