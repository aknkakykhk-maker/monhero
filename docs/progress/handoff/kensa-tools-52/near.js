// near.js <曲> <何ミリ秒> [old/]: ノーツの間がその長さより狭い所を、難易度ごとに出す。先に new_<曲>.js と old/<曲>.js を置く
const fs=require('fs');const [s,lim]=[process.argv[2],+process.argv[3]];let P;const mk=k=>(...a)=>({k,a,t:Array.isArray(a[0])?a[0][0]:a[0]});new Function('mhRegisterSong',fs.readFileSync((process.argv[4]||'new_')+s+'.js','utf8'))((id,o)=>{P=o});
for(const [k,f] of Object.entries(P)){const d=/(Easy|Normal|Hard|Expert|Master|Hell)Notes$/.exec(k);if(!d)continue;const n=f(mk('t'),mk('h'),mk('f'),mk('s'),mk('T'),mk('F'),mk('S')).flat(9).sort((a,b)=>a.t-b.t);
 for(let i=1;i<n.length;i++){const g=n[i].t-n[i-1].t;if(g>0&&g<lim)console.log(d[1],g,[n[i-2],n[i-1],n[i],n[i+1]].filter(Boolean).map(x=>x.k+JSON.stringify(x.a).slice(0,70)).join(' '));}}
