'use strict';
// Report-only adapter. Exact same-time bundles are normalized; distinct times and
// the original notes (including their coordinates, judgments, paths and ticks) are untouched.
const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto');
const fixedRef='0bd4cc86';
const pins=Object.freeze({'rhythm-chart-level.js':'54a8f7edf4bdb8536f07a8b8c032811b0dfa1d15','rhythm-hell-level.js':'75e1fa46255834d35f9019ed4bac79380c9b480a','rhythm-chart-hand-rules.js':'004651e68fb1f2cb939faadd5865bb14c65566a5','rhythm-hand-model.js':'82330785ccfc4d08546c7529f46d3dfdae1a905d'});
const cmp=(a,b)=>a<b?-1:a>b?1:0, num=(v,d=0)=>Number.isFinite(Number(v))?Number(v):d;
const stable=(x)=>x===null?'null':Array.isArray(x)?'['+x.map(stable).join(',')+']':typeof x==='object'?'{'+Object.keys(x).sort(cmp).map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':typeof x==='undefined'?'undefined':JSON.stringify(x);
const pointAtStart=(n,t)=>{const pts=n.type==='SLIDE'?n.slidePoints:n.type==='HOLD'?n.holdPoints:null;if(!Array.isArray(pts)||!pts.length)return n;let a=pts[0];for(const q of pts){if(num(q.timeMs)>t)break;a=q;}return a;};
function noteOrder(n,t){
 const a=pointAtStart(n,t),width=num(a.subLaneWidth,num(n.subLaneWidth,2));
 // Match runtime authoring coordinates: TAP/HOLD/FLICK indices are half lanes; SLIDE stores lane coordinates.
 const x=n.type==='SLIDE'?num(a.lane,num(n.lane))+width/4:(num(a.subLane,num(n.subLane,num(n.lane)*2))+width/2)/2;
 const h=n.type==='SLIDE'?num(a.sky):num(n.skyHeight);
 return [x,h,width,String(n.type||''),stable(n)];
}
function canonicalize(chart){
 if(!chart||!Array.isArray(chart.notes)||chart.notes.length<2)return chart;
 const src=chart.notes,group=new Map();
 for(let i=0;i<src.length;i++){
   const t=Number(src[i]?.timeMs);if(!Number.isFinite(t))continue;
   if(group.has(t))group.get(t).push(i);else group.set(t,[i]);
 }
 let next=null;
 for(const [t,is] of group){if(is.length<2)continue;
   const s=is.map(i=>({i,key:noteOrder(src[i],t)})).sort((a,b)=>a.key[0]-b.key[0]||a.key[1]-b.key[1]||a.key[2]-b.key[2]||cmp(a.key[3],b.key[3])||cmp(a.key[4],b.key[4]));
   if(s.every((e,i)=>e.i===is[i]))continue;
   next??=src.slice();for(let i=0;i<is.length;i++)next[is[i]]=src[s[i].i];
 }
 return next?{...chart,notes:next}:chart;
}
const normalize=canonicalize;
const gitSha=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function verified(root){
 const tools=p.resolve(root,'tools','mode');
 for(const [file,hash] of Object.entries(pins)){const filePath=p.join(tools,file);if(gitSha(fs.readFileSync(filePath))!==hash)throw Error('Source does not match fixed '+fixedRef+': '+file);}
 return {L:require(p.join(tools,'rhythm-chart-level.js')),H:require(p.join(tools,'rhythm-hell-level.js')),tools};
}
function createModel(root){
 const {L,H}=verified(root);
 function score(chart,{songId='',difficulty='MASTER',variant='canonical',formula,ticks,grid,hellModel='v3', ...opts}={}){
   const c=variant==='stock'?chart:canonicalize(chart);
   if(!['stock','canonical'].includes(variant))throw Error('Unsupported score variant: '+variant);
   const cfg={...opts,songId,difficulty,ticks,grid,formula:formula??(difficulty==='HELL'?'v3':L.levelFormulaFor(songId))};
   if(hellModel==='v4'&&difficulty==='HELL'&&L.chartHasSky(c))return {...H.hellLevel(c,cfg),variant,family:'v4-diagnostic'};
   const x=L.chartLevel(c,cfg);
   return {...x,exact:x.strain?L.LEVEL_SCALE*x.strain.raw*x.factor/10:null,variant,family:cfg.formula};
 }
 return {score,canonicalize,normalize,L,H};
}
module.exports={canonicalize,normalize,noteOrder,stable,verified,createModel,fixedRef,pins};
