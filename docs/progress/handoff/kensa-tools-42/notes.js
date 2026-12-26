// notes.js <写し> <出力>: 組み立てた本体から3曲の全難易度のノーツ列を出す
const [,,dir,out]=process.argv;const m=require(dir+'/tools/mode/rhythm-runtime-notes.js');const rt=m.loadRuntime();
const o={};console.log(Object.keys(rt).slice(0,40).join(' '));
const songs=rt.RHYTHM_SONGS||rt.songs||[];console.log(songs.length);
for(const s of songs){if(!/^(departure|departure_short|grievous_lady)(_hell_debug)?$/.test(s.songId))continue;console.log(s.songId,Object.keys(s).join(','),Object.keys(s.difficulties||{}));
 for(const [d,c] of Object.entries(s.difficulties||{}))o[s.songId+'/'+d]={level:c.level,notes:JSON.parse(JSON.stringify(c.notes||[]))}}
require('fs').writeFileSync(out,JSON.stringify(o));for(const k in o)console.log(k,o[k].level,o[k].notes.length,JSON.stringify(o[k].notes[3]));
