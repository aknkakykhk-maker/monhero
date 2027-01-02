await fresh(5);const put=(c)=>ev((c)=>{let s=document.getElementById('vv');if(!s){s=document.createElement('style');s.id='vv';document.head.append(s);}s.textContent=c;},c);
const one=async(n,css)=>{await put(css);await until('ally');await calm();await T(500);await stage(n,()=>done(0.9),2700);};
const V='[data-beat-quest-battle]>.bqv-battle-lock:not(#a):not(#b){visibility:visible!important}';
await one('捨て','');for(const k of [1,2,3]){await one('裏あり'+k,V);await one('裏なし'+k,'');}
