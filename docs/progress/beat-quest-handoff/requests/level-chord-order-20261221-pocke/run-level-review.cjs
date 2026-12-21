'use strict';
// Usage: node run-level-review.cjs CHECKOUT CANONICAL_MODULE PRIOR_A_CSV > levels.json
const fs=require('node:fs'),p=require('node:path'),h=require('node:crypto'),a=require('node:assert/strict');
if(process.argv.length!==5)throw Error('Usage: node run-level-review.cjs CHECKOUT CANONICAL_MODULE PRIOR_A_CSV');
const [root,impl,prior]=process.argv.slice(2).map(x=>p.resolve(x));
const paths={'monster-hero/data/rhythm-mode.js':'7b1709de77ff8a2d3422e96d434907ecc1ac67d8','tools/mode/rhythm-chart-level.js':'54a8f7edf4bdb8536f07a8b8c032811b0dfa1d15','tools/mode/rhythm-hell-level.js':'75e1fa46255834d35f9019ed4bac79380c9b480a'};
for(const [rel,sha] of Object.entries(paths)){const b=fs.readFileSync(p.join(root,rel));a.equal(h.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,rel);}
const L=require(p.join(root,'tools/mode/rhythm-chart-level.js')),H=require(p.join(root,'tools/mode/rhythm-hell-level.js')), rt=L.loadRuntimeSongs(), candidate=require(impl);
const fn=candidate.canonicalize??candidate.canonicalizeChart??candidate.normalizeChart;
a.equal(typeof fn,'function','candidate must export canonicalize(chart)');
const csv=fs.readFileSync(prior,'utf8').trimEnd().split(/\r?\n/), columns=csv.shift().split(',');
const aBy=new Map();
for(const line of csv){const r=[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(x=>x[1].replace(/""/g,'"'));a.equal(r.length,columns.length);
 const item=Object.fromEntries(columns.map((k,i)=>[k,r[i]]));aBy.set(item.song_id+'/'+item.difficulty,item);}
a.equal(aBy.size,690);
const dList=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'],rows=[],clamp=x=>Math.max(L.LEVEL_MIN,Math.min(L.LEVEL_MAX,Math.round(x)));
function displayRaw(chart,formula,d,id,tick){
 const s=L.chartLevel(chart,{formula,difficulty:d,songId:id,ticks:tick});
 const raw=L.LEVEL_SCALE*Math.pow(s.strain.raw*s.factor,L.LEVEL_GAMMA)/10;
 a.equal(clamp(raw),s.level,id+'/'+d+' native formula scale');
 return raw;
}
function detailRaw(chart,id,ticks){
 const v=H.hellLevel(chart,{ticks,songId:id});if(!v)return null;
 const S=H.speedOf(chart,L.WORK_V3,ticks,L.TICK_WORK,undefined,{songId:id});
 const C=H.coordOf(H.perNote(H.extract(chart)));
 const raw=H.combine(S,C)*L.DIFFICULTY_LEVEL_FACTOR.HELL;
 a.equal(clamp(raw),v.level,id+' HELL v4 scale');return raw;
}
for(const songId of rt.RHYTHM_DEMO_SONG_IDS){
 const song=rt.RHYTHM_SONGS.find(s=>s.songId===songId);a.ok(song);
 for(const d of dList){
  const c=d==='HELL'?rt.RHYTHM_HELL_CHARTS[songId]:song.difficulties[d];a.ok(c?.notes?.length);
  const oldNotes=JSON.stringify(c.notes), norm=fn(c), opt={};
  a.equal(JSON.stringify(c.notes),oldNotes,'source mutation');
  a.equal(norm.notes.length,c.notes.length);
  a.deepEqual(norm.notes.map(n=>JSON.stringify(n)).sort(),c.notes.map(n=>JSON.stringify(n)).sort(),'note content changed');
  const tick=rt.chartTickList(songId,c,d);
  // Keep the same rhythm and same chart note heads/tails, including native tick data.
  const formula=d==='HELL'?'v3':L.levelFormulaFor(songId);
  const oldRaw=displayRaw(c,formula,d,songId,tick),newRaw=displayRaw(norm,formula,d,songId,tick);
  if(d==='HELL'&&L.chartHasSky(c)){opt.oldV4Raw=detailRaw(c,songId,tick);opt.newV4Raw=detailRaw(norm,songId,tick);}
  const priorA=aBy.get(songId+'/'+d);a.equal(Number(priorA.shown),Number(c.level));a.equal(Number(priorA.notes),c.notes.length);
  const freezeReason=Number.isFinite(L.LEVEL_OVERRIDES[songId]?.[d])?'明示固定':songId===L.LEVEL_ANCHOR.songId&&d===L.LEVEL_ANCHOR.difficulty?'基準譜面':songId==='three_y_three_s'&&d==='HELL'?'企画意図 r1126-110 追記2（LAMIA並み）':null;
  if(freezeReason)opt.freezeReason=freezeReason;
  opt.priorAPreview=Number(priorA.proposal_A);
  const counted=new Map();for(const n of c.notes)counted.set(n.timeMs,1+(counted.get(n.timeMs)||0));
  const exactChords=[...counted.values()].filter(n=>n>1).length;
  if(exactChords===0)a.equal(oldRaw,newRaw,'no same-time inputs but output changed');
  rows.push({songId,title:song.displayName+(song.subtitle?' '+song.subtitle:''),difficulty:d,currentDisplayed:Number(c.level),formula,notes:c.notes.length,exactChords,oldRaw,newRaw,...opt});
 }
}
a.equal(rows.length,690);a.equal(rt.RHYTHM_DEMO_SONG_IDS.length,115);
console.log(JSON.stringify({version:1,source:{main:'0bd4cc86e903a9fcfa53571f8796deb87424233c',chartBlob:paths['monster-hero/data/rhythm-mode.js']},rows}));
