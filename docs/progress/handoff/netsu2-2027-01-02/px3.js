// 技の演出: 幕が覆っている間の同じ時刻を、裏あり(強制表示)と裏なしで撮る。演出を止めて同じコマで比べるので、版の違いやくじに左右されない
const fs=require('fs');fs.mkdirSync(process.env.PX,{recursive:true});await fresh(5);
for(const [w,h] of [[390,844],[844,390]]){await page.setViewportSize({width:w,height:h});await until('ally');await calm();await T(500);
await ev(()=>{const o=window.setTimeout;window.__to=o;window.__hold=false;});
void done(.9);await page.waitForSelector('.mhqs[data-bq-full]',{timeout:20000});await T(500);
// 幕が出ている時に固定: 印を残し、rAF と動きを止める
await ev(()=>{const r=document.querySelector('.mhqs[data-bq-full]');const c=r.cloneNode(true);const src=[...r.querySelectorAll('canvas')];[...c.querySelectorAll('canvas')].forEach((k,i)=>{try{k.getContext('2d').drawImage(src[i],0,0);}catch(e){}});c.id='frozen';c.style.zIndex=99;c.style.animation='none';document.querySelector('[data-beat-quest-battle]').append(c);window.__f=c;});
await T(3500);for(const k of ['hide','show']){await ev((k)=>{const c=window.__f;if(k==='hide')c.setAttribute('data-bq-full','');else c.removeAttribute('data-bq-full');for(const a of document.getAnimations()){a.pause();a.currentTime=500;}},k);await T(400);const v=await ev(()=>getComputedStyle(document.querySelector('.bqp-field')).visibility);console.log(w,k,v);await page.screenshot({path:`${process.env.PX}/${k}-${w}.png`});}
await ev(()=>{window.__f.remove();for(const a of document.getAnimations())a.play();});await T(500);}
