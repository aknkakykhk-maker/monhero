'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8');
const charts=vm.runInNewContext(src+';RHYTHM_HELL_CHARTS',{},{timeout:10000});
const notes=Object.values(charts).flatMap(c=>c.notes);
const air=notes.filter(n=>n.type==='FLICK'&&n.skyHeight>0);
const directions={};
for(const d of ['left','right','up'])directions[d]=air.filter(n=>(n.flickDir||'up')===d).length;
const skyEnding=n=>n.endFlick&&n.slidePoints?.at(-1)?.sky>0;
const duet=charts.beyond_the_same_sky_short.notes.filter(n=>n.timeMs===147086&&n.skyHeight>0&&n.type==='FLICK');
const sweet=charts.sweet_trap.notes.find(n=>n.endTimeMs===8073&&skyEnding(n));
assert(sweet);assert.deepEqual(Array.from(duet,n=>n.flickDir).sort(),['left','right']);
assert.equal(air.length,directions.left+directions.right+directions.up);
const facts={charts:Object.keys(charts).length,notes:notes.length,standaloneAirFlicks:directions,
 skySlideFlicksEndingInAir:notes.filter(skyEnding).length,
 sweet_trap:{type:sweet.type,from:sweet.timeMs,to:sweet.endTimeMs,endHeight:sweet.slidePoints.at(-1).sky},beyond_the_same_sky_short:duet};
console.log(facts);
fs.writeFileSync(path.join(__dirname,'chart.json'),JSON.stringify(facts,null,2)+'\n');
