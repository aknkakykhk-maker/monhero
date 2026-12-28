const path=require('path'),fs=require('fs'),S=process.argv[2];process.chdir(path.join(S,'kN'));
const rt=require(path.join(S,'kN/tools/mode/rhythm-runtime-notes.js')).loadRuntime();
const out={};for(const id of process.argv.slice(3)){const s=rt.RHYTHM_SONGS.find(x=>x.songId===id);out[id]={bgm:s.bgmTrackId,d:{}};for(const [d,c] of Object.entries(s.difficulties))if(c&&c.notes)out[id].d[d]={level:c.level,n:c.notes.length,t:c.notes.map(n=>n.timeMs),end:Math.max(...c.notes.map(n=>n.endTimeMs||n.timeMs))};}
fs.writeFileSync(path.join(S,'notes.json'),JSON.stringify(out));for(const k in out)console.log(k,out[k].bgm,Object.entries(out[k].d).map(([d,x])=>d+' Lv'+x.level+' '+x.n+' 初'+x.t[0]+' 終'+x.end).join(' | '));
