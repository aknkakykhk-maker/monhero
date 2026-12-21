'use strict';
// Offline read-only experiment. Invoke from a pinned checkout: node absolute/path/to/measure.cjs CHECKOUT OUTDIR.
// Optional argv[4]=approved DEINOS individual chart JSON, argv[5]=reference preview native scroll table JS (no file writes to checkout).
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(process.argv[2]||'.'),out=path.resolve(process.argv[3]||'.'),mode=path.join(root,'tools/mode');
const L=require(mode+'/rhythm-chart-level.js'),H=require(mode+'/rhythm-hell-level.js'),all=L.loadRuntimeSongs();
const R=vm.runInNewContext(fs.readFileSync(root+'/monster-hero/data/rhythm-mode.js','utf8')+'\n;({rhythmScrollSet,rhythmScrollPos,rhythmScrollEarlyTouches,travel:RHYTHM_SCROLL_FX_PROBE_TRAVEL})',{Date,Math,Number,Array,Object,JSON,String,Set});
const checker=fs.readFileSync(mode+'/rhythm-scroll-fx-check.js','utf8');
const slice=(a,b)=>checker.slice(checker.indexOf(a), checker.indexOf(b,checker.indexOf(a)));
const FX_RULE=Function('return '+slice('Object.freeze({\n  travel:2150','// 前の版').trim().replace(/;$/,''))();
const fxJudge=Function('R','FX_RULE',slice('function fxJudge(c,beat){','\n{\n  const seen=new Set()')+';return fxJudge;')(R,FX_RULE);
const tgrid=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
const settings=fs.readFileSync(root+'/monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx','utf8'),tags=(settings.match(/const RHYTHM_SONG_GENRE_TAGS = Object\.freeze\(\{([\s\S]*?)\n\}\);/)||[])[1]||'';
const bosses=new Set([...tags.matchAll(/^\s*'?([A-Za-z0-9_]+)'?:\s*Object\.freeze\(\[[^\]]*'boss'/gm)].map(x=>x[1]));
const errprone=new Set(['evans/EXPERT/84687','evans/MASTER/84687','evans/HELL/84687']);
const DT=1000/120,cap=(v,a,b)=>Math.min(b,Math.max(a,v)),scale=(v)=>v<0?Math.min(1,.75+.25*Math.min(1,-v)):v<=1?.75*(1-v):Math.min(1,Math.log(v)/Math.log(8));
const velocity=(t,g)=>(R.rhythmScrollPos(t+DT/2,g)-R.rhythmScrollPos(t-DT/2,g))/DT;
const csv=v=>'"'+String(v??'').replace(/"/g,'""')+'"',r6=x=>Number.isFinite(x)?+x.toFixed(6):null;
function gcalc(c,id,d,beat){
 if(!c.scrollChanges?.length)return {G:0,hit:0,peak:0,mean:0,kinds:'none',gate:'FXなし',known:0};
 if(!(beat>0))return {G:0,hit:0,kinds:'未測',gate:'未測:拍不明',known:0};
 const j=fxJudge(c,beat),errs=j.errs.slice(),skip=new Set(),groups=Object.keys(c.scrollGroups||{}),last=c.scrollChanges.at(-1);
 for(const travel of R.travel){for(const n of R.rhythmScrollEarlyTouches(c.scrollChanges,c.notes,travel,c.scrollGroups)){const key=id+'/'+d+'/'+n.timeMs;if(errprone.has(key))skip.add(+n.timeMs);else if(!errs.includes('早触れ'))errs.push('早触れ');}}
 if(typeof last?.[1]!=='string'&&Number(last?.[1])===0)errs.push('終端停止');
 const fx=c.scrollFx;if(Array.isArray(fx)){const kinds=new Set(['stop','back','backHold','rush','ease','speed']),ms=a=>typeof a==='string'&&a.includes(':')?+a.split(':')[0]*60000 + +a.split(':')[1]*1000:Number(a);
 const b=fx.map(x=>({...x,at:ms(x.at)})).sort((a,b)=>a.at-b.at);if(b.some((x,i)=>!Number.isFinite(x.at)||!kinds.has(x.kind)||i&&b[i-1].at+(Number(b[i-1].len)||0)>x.at+.000001))errs.push('不明種別/区間重複');}
 let worst=0;const start=Math.max(0,Number(c.scrollChanges[0][0])-1000),end=Math.min(c.durationMs,Number(last[0])+3000),fr=1000/60;
 for(const t of [R.travel[0],R.travel[5],R.travel[11]]){R.rhythmScrollSet(c.scrollChanges,t,c.scrollGroups);for(const g of [undefined,...groups]){let prev=R.rhythmScrollPos(start,g);for(let x=start+fr;x<=end;x+=fr){const p=R.rhythmScrollPos(x,g);worst=Math.max(worst,Math.abs(p-prev)/t);prev=p;}}}if(worst>.25+1e-12)errs.push('1コマ25%超');
 const head=new Map(),times=new Map(),kinds=new Set();
 R.rhythmScrollSet(c.scrollChanges,2150,c.scrollGroups);
 for(const n of c.notes){let t=+n.timeMs;if(skip.has(t))continue;let sum=0,m=0;for(let i=0;i<36;i++){let x=t-300+i*DT,vc=velocity(x),vg=n.scrollGroup==null?vc:velocity(x,n.scrollGroup),q=(vc-1)*(vg-1)>0?Math.min(scale(vc),scale(vg)):0;sum+=q;m=Math.max(m,q);}let v=.6*sum/36+.4*m;if(v<=1e-6)v=0;head.set(n,v);times.set(t,Math.max(times.get(t)||0,v));}
 const stop=new Set();for(let t=start;t<=end;t+=DT){let v=velocity(t);if(v<-.01)kinds.add('逆走');if(Math.abs(v)<.01)kinds.add('停止');if(v>1.8)kinds.add('急加速');if(v>.05&&v<.99||v>1.01&&v<=1.8)kinds.add('緩急');}
 R.rhythmScrollSet(null);const rows=[...times].sort((a,b)=>a[0]-b[0]),lastHit=Math.max(...c.notes.map(n=>+n.timeMs)),wins=[];
 for(let t=0;t<=lastHit;t+=1000){let total=0;for(const [nt,x] of rows)if(nt>=t&&nt<t+4000)total+=x;wins.push(Math.min(1,total/8));}
 const peak=Math.max(...wins),mean=wins.reduce((s,x)=>s+x,0)/wins.length;
 return {G:errs.length?0:.7*peak+.3*mean,hit:rows.filter(y=>y[1]>0).length,peak,mean,kinds:[...kinds].join('/'),gate:errs.length?'不採点: '+errs.join(';'):skip.size?'既知の早触れ '+[...skip].join('/')+'ms除外':'合格',known:skip.size,errors:errs,beat,worst,head};
}
function calc(s,d,c,custom=null){const id=s.songId,shown=custom?.level??c.level,beat=custom?.grid?.beatMs??(c.scrollChanges?.length?JSON.parse(fs.readFileSync(mode+'/authoring/'+id.replace(/_/g,'-')+'-v3-audio.json')).timing.beatMs:null);
 const f=L.DIFFICULTY_LEVEL_FACTOR[d],ticks=all.chartTickList(id,c,d,custom?.grid);
 let S,C=0,official;
 const v4=d==='HELL'&&L.chartHasSky(c);if(v4){S=H.speedOf(c,L.WORK_V3,ticks,L.TICK_WORK,undefined,{songId:id});C=H.coordOf(H.perNote(H.extract(c)));official=H.hellLevel(c,{songId:id,ticks}).level;}
 else{const z=L.chartLevel(c,{formula:d==='HELL'?'v3':L.levelFormulaFor(id),ticks,songId:id,difficulty:d});S=L.LEVEL_SCALE*z.strain.raw/10;official=z.level;}
 const g=gcalc(c,id,d,beat),fx=k=>(v4?H.combine(S+k*g.G,C):S+k*g.G)*f,round=x=>cap(Math.round(x),L.LEVEL_MIN,L.LEVEL_MAX);
 const old=fx(0);assert.equal(round(old),official,id+'/'+d);
 const anchor=id===L.LEVEL_ANCHOR.songId&&d===L.LEVEL_ANCHOR.difficulty;
 const override=!custom&&Number.isFinite(L.LEVEL_OVERRIDES[id]?.[d]);const fixed=!!(override||anchor);
 const row={song_id:id,title:s.displayName+(s.subtitle?' '+s.subtitle:''),difficulty:d,boss:+bosses.has(id),notes:c.notes.length,shown:+shown,baseline_raw:r6(old),baseline_formula:official,S:r6(S),C:v4?r6(C):'',fx_kind:g.kinds,gate:g.gate+(d==='HELL'&&!v4?'／空中なし地上v3代用':''),fixed:anchor?'基準曲':override?'明示固定':'',affected_heads:g.hit,G:r6(g.G),G_peak:r6(g.peak??0),G_mean:r6(g.mean??0),raw_A:r6(fx(4)),raw_B:r6(fx(7)),direct_A:fixed?0:round(fx(4))-official,direct_B:fixed?0:round(fx(7))-official,order_A:0,order_B:0,proposal_A:0,proposal_B:0,delta_A:0,delta_B:0};
 row.proposal_A=row.shown+row.direct_A;row.proposal_B=row.shown+row.direct_B;return row;}

module.exports={all,L,H,R,cap,gcalc,calc,root,mode,out};
