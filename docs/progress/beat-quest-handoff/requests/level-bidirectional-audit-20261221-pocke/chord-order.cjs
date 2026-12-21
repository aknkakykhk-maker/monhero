'use strict';
// Pass the pinned repository root. Read-only diagnostic; no chart data is written.
const root=require('node:path').resolve(process.argv[2]||'.'),p=require('node:path');
const L=require(p.join(root,'tools/mode/rhythm-chart-level.js')),H=require(p.join(root,'tools/mode/rhythm-hell-level.js'));
const R=L.loadRuntimeSongs(),rows=[];
for(const id of R.RHYTHM_DEMO_SONG_IDS){
 const chart=R.RHYTHM_HELL_CHARTS[id]; if(!L.chartHasSky(chart))continue;
 const ticks=R.chartTickList(id,chart,'HELL'),o={songId:id,ticks};
 const alt=chart.notes.slice();let chords=0,changed=0;
 for(let i=0;i<alt.length;){let j=i+1;while(j<alt.length&&alt[j].timeMs===alt[i].timeMs)j++;if(j-i>1&&++chords%2===0){alt.splice(i,j-i,...alt.slice(i,j).reverse());changed++;}i=j;}
 const a=H.hellLevel(chart,o),b=H.hellLevel({...chart,notes:alt},o);
 rows.push({id,shown:chart.level,orig:a.level,alt:b.level,origExact:a.exact,altExact:b.exact,changed});
}
console.log(JSON.stringify({count:rows.length,exact_changed:rows.filter(v=>v.origExact!==v.altExact).length,rounded_up:rows.filter(v=>v.orig<v.alt).length,rounded_down:rows.filter(v=>v.orig>v.alt).length},null,2));
console.log('song_id,shown,original,permuted,original_exact,permuted_exact,same_time_groups_permuted');
for(const {id,shown,orig,alt,origExact,altExact,changed} of rows)console.log([id,shown,orig,alt,origExact,altExact,changed].join(','));
