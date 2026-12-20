const assert=require('node:assert/strict');
module.exports=async({p,book,W,H,log,write,shot,wait,tap,button,bookmark,cover,check})=>{
 const endOf=async n=>{
    await check(n-1,book[n-1][1].length-1);await tap('.fl-page');await wait('.fl-go');await shot('after-'+n);
    assert.deepEqual(await bookmark(),{last:13,chapter:13,line:0,thoughts:true});
 };
 const exit=async stamp=>{
   await tap('.mh-flower header button');await wait('[data-xmas-special-entry]');await shot('return-'+stamp,900);
   const entry=await p.evaluate(()=>{const e=document.querySelector('[data-xmas-special-entry]');return {t:e.innerText,newPart:e.querySelector('.mh-fl-new')?.getAttribute('aria-label')||null,bgm:Audio_.currentBgmKey()}});
   if(process.env.EXPECT_NEW!==undefined && stamp!=='again')
     assert.equal(!!entry.newPart,process.env.EXPECT_NEW==='1');
   if(stamp==='again')assert.equal(entry.newPart,null);
   console.log(stamp,entry.newPart,entry.t.replace(/\s+/g,' '));log.play.push({stamp,entry,saved:await bookmark()});write();
 };
 await tap('.fl-go');await endOf(13);
 if(process.env.STOP_13){await exit('13');return}
 await tap('.fl-go');await check(13,0);
 if(process.env.ENTER_FIRST){await cover();await exit('first');return}
 await p.evaluate(async count=>{
   for(let i=0;i<count;i++){
     const old=document.querySelector('.fl-paper');old.closest('button').click();await Promise.resolve();
     let j=0;while(old.isConnected&&j++<40)await new Promise(r=>requestAnimationFrame(r));
     if(old.isConnected)throw Error('no advance '+i);
   }
 },book[13][1].length-1);
 await endOf(14);await exit('14');
 await tap('[data-xmas-special-entry]');await wait('.fl-go');await shot('returned-14');
 await exit('again');
};
