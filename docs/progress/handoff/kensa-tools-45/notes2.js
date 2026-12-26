// 新旧の譜面の時刻だけを取り出す(t/h/f/s/T/F/S の1つ目の引数)
const fs=require('fs');const out={};
for(const s of ['stay_with_me','stay_with_me_short','amakakeru_tsubasa','walkure_short'])for(const [v,p] of [['旧','old/'],['新','w1/monster-hero/rhythm-charts/']]){
 let parts={};const g=(...a)=>a[0];const mhRegisterSong=(id,o)=>{parts=o;};new Function('mhRegisterSong',fs.readFileSync(p+s+'.js','utf8'))(mhRegisterSong);
 for(const [k,f] of Object.entries(parts)){try{const d=k.match(/(Easy|Normal|Hard|Expert|Master|Hell)Notes$/);if(!d)continue;out[`${s}|${d[1]}|${v}`]=f(g,g,g,g,g,g,g).flat(9).filter(Number.isFinite);}catch(e){console.error(s,k,e.message)}}}
fs.writeFileSync('times.json',JSON.stringify(out));console.log(Object.entries(out).map(([k,v])=>k+':'+v.length).join(' '));
