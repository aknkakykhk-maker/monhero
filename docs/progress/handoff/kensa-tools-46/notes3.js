// 新旧の譜面の時刻と、いちばん早いノーツ・同時の数・間の狭さ
const fs=require('fs');const out={};
for(const s of ['erfolg','kimimachi_loop','mou_hitotsu_no_sekai_e','sparkling_pink_overture'])for(const [v,p] of [['旧','old/'+s+'.js'],['新','new_'+s+'.js']]){let parts={};const g=(...a)=>a[0];new Function('mhRegisterSong',fs.readFileSync(p,'utf8'))((id,o)=>{parts=o;});
 for(const [k,f] of Object.entries(parts)){const d=k.match(/(Easy|Normal|Hard|Expert|Master|Hell)Notes$/);if(!d)continue;try{const t=f(g,g,g,g,g,g,g).flat(9).filter(Number.isFinite);out[`${s}|${d[1]}|${v}`]=t;}catch(e){console.log('ERR',s,k,e.message)}}}
fs.writeFileSync('times.json',JSON.stringify(out));for(const s of ['erfolg','kimimachi_loop','mou_hitotsu_no_sekai_e','sparkling_pink_overture'])for(const v of '旧新')console.log(s,v,['Easy','Normal','Hard','Expert','Master','Hell'].map(d=>{const t=out[`${s}|${d}|${v}`]||[];return d[0]+d[1]+':'+t.length+'('+Math.min(...t)+'〜'+Math.max(...t)+')'}).join(' '));
