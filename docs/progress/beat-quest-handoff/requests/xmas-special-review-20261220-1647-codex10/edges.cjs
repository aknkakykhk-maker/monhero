const assert=require('node:assert/strict');
module.exports=async({p,book,W,H,log,write,shot,wait,tap,button,bookmark,cover,check})=>{
 const walk=async count=>p.evaluate(async num=>{
   for(let j=0;j<num;j++){
     const f=document.querySelector('.fl-paper');
     if(!f)throw Error('missing paper at '+j);
     f.closest('button').click();await Promise.resolve();
     let n=0;while(f.isConnected&&n++<40)await new Promise(r=>requestAnimationFrame(r));
     if(f.isConnected)throw Error('no change at '+j);
   }
 },count);
 const B=x=>{log.play.push(x);console.log('OK',x)};
 const fail=async v=>p.evaluate(on=>{
   if(!window.normalSave){
     window.normalSave=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){
       if(window.failBookmark&&k===xmasSpecialKey)throw new DOMException('test','QuotaExceededError');
       return window.normalSave.call(this,k,v)
     }
   }
   window.failBookmark=on;
 },v);
 const read=async()=>p.evaluate(()=>JSON.parse(localStorage.getItem(xmasSpecialKey)));
 const toggle=()=>tap('.fl-choice-row button[aria-pressed]');
 const picture=async(id,stamp)=>{
   await check(0,id);const before=await bookmark();
   await button('絵を見る');
   await p.waitForSelector('.fl-paper',{state:'detached'});
   const at=await p.evaluate(()=>({who:document.elementFromPoint(innerWidth/2,innerHeight/2)?.closest('button')?.getAttribute('aria-label'),seats:document.querySelector('.fl-guest-stage')?.dataset.seats}));
   await shot(stamp+'-art');assert.equal(at.who,'文章に戻る');assert.ok(+at.seats>0);
   await p.touchscreen.tap(W/2,H/2);await wait('.fl-paper');await check(0,id);assert.deepEqual(await bookmark(),before);
   B('art toggle via center '+id+' seats='+at.seats);
 };
 await tap('.fl-go');await check(0,0);const base=await bookmark();assert.deepEqual(base,await read());
 await fail(true);await tap('.fl-page');await check(0,1);await wait('.mh-flower [role="alert"]');
 await shot('edge-quota');assert.deepEqual(await read(),base);B('quota warning and old bookmark');
 await fail(false);await tap('.fl-page');await check(0,2);await p.waitForSelector('.mh-flower [role="alert"]',{state:'detached'});assert.equal((await read()).line,2);B('recovery on next tap');
 await walk(31);await check(0,33);await shot('edge-cast');await picture(33,'edge-cast');
 await p.touchscreen.tap(W/2,H/2);await check(0,34);B('guest stage tap advances');
 await tap('.fl-prev');await check(0,33);B('previous restores guest');
 await walk(83);await check(0,116);await shot('edge-three',1250);await picture(116,'edge-three');
 await walk(20);await check(0,136);await shot('edge-thought-on');await cover();await toggle();assert.equal((await bookmark()).thoughts,false);
 await tap('.fl-go');await check(0,139);await shot('edge-thought-off');B('off resuming 136 skips to 139');
 await tap('.fl-prev');await check(0,135);B('off reverse 139 to 135');
 await cover();await toggle();await tap('.fl-go');await tap('.fl-page');await check(0,136);await tap('.fl-page');await check(0,139);B('on first read 135 to 136 to 139');
 await tap('.fl-prev');await check(0,136);B('on reverse 139 to 136');
 await cover();await tap('.mh-flower header button');await wait('[data-xmas-special-entry]');
 const blocked='**/data/xmas-special-2026.json*';
 await p.route(blocked,r=>r.fulfill({status:503,contentType:'text/plain',body:'temporary unavailability'}));
 await tap('[data-xmas-special-entry]');await p.getByText('読み込めませんでした。イベントから開き直してください。',{exact:true}).waitFor({timeout:5000});
 await shot('edge-fetch');await tap('.mh-flower header button');await p.unroute(blocked);
 await tap('[data-xmas-special-entry]');await wait('.fl-go');await tap('.fl-go');await check(0,136);B('503 then reopen keeps bookmark');
 await cover();await tap('.mh-flower header button');await wait('[data-xmas-special-entry]');
 await p.route('**/images/xmas-special-2026/ichika/ep01-r0017.webp*',r=>r.fulfill({path:process.cwd()+'/monster-hero/images/xmas-special-2026/ichika/illust-01.webp',contentType:'image/webp'}));
 await tap('[data-xmas-special-entry]');await wait('.fl-go');await button('お話を選ぶ');await tap('.mh-flower .mhg-plate');await check(0,0);await walk(17);await wait('.fl-has-insert');await check(0,17);
 await shot('edge-slot-local-only');await button('絵を見る');await wait('.fl-insert-only');await tap('.fl-page');await check(0,17);await tap('.fl-prev');await check(0,16);
 assert.equal(await p.locator('.fl-insert-sheet').count(),0);B('simulated optional slot 17, picture, previous 16');
 await tap('.fl-page');await wait('.fl-has-insert');await walk(4);await check(0,21);
 assert.equal(await p.locator('.fl-insert-sheet').count(),0);B('simulated slot 17 to 21 unload');
 write();
};
