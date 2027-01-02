const put=(c)=>ev((c)=>{let s=document.getElementById('vv');if(!s){s=document.createElement('style');s.id='vv';document.head.append(s);}s.textContent=c;},c);
await fresh(5); await until('ally'); await calm(); await T(1500);
const R='[data-beat-quest-battle] ',N=':not(#a):not(#b)';
const bg=R+':is(.bqp-sky,.bqp-near)'+N,sky=R+'.bqp-sky'+N,near=R+'.bqp-near'+N,br=R+'.bqbr'+N,no='{animation:none!important}';
await T(3500);const f=()=>ev(()=>document.getAnimations().filter(a=>a.playState!=='finished'&&a.effect.getComputedTiming().iterations===Infinity).map(a=>a.animationName+':'+a.playState+':'+Math.round(a.currentTime)).join(' '));
console.log(await f());await T(1000);console.log(await f());
for(const k of [1,2]){await sample('now'+k,3);}
await until('foe');await calm();await T(2000);console.log(await f());await sample('foeturn',3);
