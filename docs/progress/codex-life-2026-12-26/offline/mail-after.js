// 置き手紙のオフライン検証。通信は外へ出さず、画面・画像は手元の配信物、相手は架空。
const {start,dims}=require('./mail-test'),{launch}=require('./mail-life'),assert=require('node:assert/strict');
const to='[data-alf-mail-to]',send='[data-alf-mail-send]',result='[data-alf-mail-result]',retry='[data-alf-mail-retry]',close='[data-alu-sheet-close]';
const write='[data-assistant-life-visit-open="write"]',read='[data-assistant-life-visit-open="notes"]',input='[data-alf-mail-input]';
async function check(browser,w,h,count=10){
 const {db,page,tap,shot}=await start(browser,w,h,count,{incoming:count===50?50:3});
 const loc=s=>page.locator(s);
 const wait=async()=>{await loc(result).waitFor();await page.waitForFunction(()=>![...document.querySelectorAll('.alf-mail button')].some(b=>b.innerText.includes('止める')),null,{timeout:28000})};
 const snap=async key=>{
   if(count===10)await shot('after-'+key);
   const invalid=await page.evaluate(()=>[...document.querySelectorAll('.alf-mail,.alf-mail .foot,.alf-mail .scroll,.alf-mail button')].filter(el=>el.clientWidth+2<el.scrollWidth || el.getBoundingClientRect().right>innerWidth+2).map(e=>e.innerText.slice(0,18)));
   assert.deepEqual(invalid,[]);
 };
 try{
   await snap('list');
   await tap(write);
   if(count===0){await page.getByText('フレンドの登録後に利用できます').waitFor();assert.equal(await loc(to).count(),0);console.log('0人 OK');return}
   await loc(to).first().waitFor();
   assert.equal(await loc(to+':checked').count(),count);
   assert.match(await loc(send).innerText(),new RegExp('\\+'+(count*50)));
   await snap('write');
   if(count===10){
     await loc(input).fill('本名は書けません');assert(await loc(send).isDisabled());
     await loc('[data-alf-mail-recent]').selectOption('1');
     assert.equal(await loc(input).inputValue(),'昨日はありがとう！');
     await tap(to);
     await loc('[data-alf-mail-edit]').nth(1).click();
     await loc(input).fill('また一緒に演奏しよう！');
     await tap('[data-alf-mail-done]');
     await snap('personal');
     db.dropAfter=db.list[2].id;db.cut=true;
     await tap(send);await wait();await loc(retry).waitFor();
     assert.equal(db.posts.length,2);
     if(w===390)await shot('after-retry');
     db.offline=false;await tap(retry);await wait();
     assert.equal(db.posts.length,9);
     assert.equal(db.posts[0].note,'また一緒に演奏しよう！');
     assert.equal(db.posts[1].note,'昨日はありがとう！');
   }else{await tap(send);await wait();assert.equal(db.posts.length,count)}
   assert.equal(new Set(db.posts.map(r=>r.host_id)).size,db.posts.length);
   assert.equal(db.max,1);
   assert.match(await loc(result).innerText(),new RegExp('\\+'+(db.posts.length*50)));
   if(w===390&&count===10)await shot('after-result');
   await tap(close);
   if(count===50)await page.evaluate(()=>alfFetchVisits(true));
   await tap(read);
   await loc('[data-alf-mail-thanks]').waitFor();
   await snap('read');
   if(count===50)assert.equal(await loc('[data-alf-note]').count(),50);
   await tap('[data-alf-mail-thanks]');await wait();
   assert.equal(db.patches.length,Math.min(count,count===50?50:3));
   assert.equal(db.max,1);
   await tap(close);await tap(write);
   if(count===10)await loc(to).first().waitFor();else await page.getByText(/今日送れる相手はいません/).waitFor();
   assert.equal(await loc(to).count(),count===10?1:0);
   await tap('[data-alf-mail-sent] summary');
   assert.equal(await loc('[data-alf-mail-sent] p').count(),db.posts.length);
   if(count===10 && w===390)await shot('after-delivered');
   console.log(w,h,count,'人',db.posts.length,'通',db.patches.length,'お礼 OK');
 }catch(err){
   console.log(w,h,count,'エラー',await page.evaluate(()=>document.querySelector('.alf-mail')?.innerText.slice(0,240)),db.posts.length,db.patches.length);
   await shot('failed-after');throw err;
 }finally{await page.context().close()}
}
async function guard(b){
 const {db,page,tap}=await start(b);
 const ids=db.list.map(f=>f.id);
 try{
   await page.evaluate(ids=>{assistantLifeFriendSetSettings({muted:[ids[0]],noteOff:[ids[1]]})},ids);
   await tap(write);await page.locator(to).first().waitFor();
   assert.equal(await page.locator(to).count(),8);
   db.blocked.add(ids[2]);
   await tap(send);await page.locator('[data-alf-mail-status="送信済み"]').nth(6).waitFor();
   assert.deepEqual(db.posts.map(r=>r.host_id),ids.slice(3));
   await tap(close);await tap(read);
   await page.locator('[data-alf-notes]').waitFor();
   assert.equal(await page.locator('[data-alf-note-text]').count(),0);
   assert.equal(await page.locator('[data-alf-mail-thanks]').count(),0);
   await tap(close);
   db.blocked.clear();
   await page.evaluate(()=>assistantLifeFriendSetSettings({noteShow:false}));
   await tap(write);await page.locator(to).first().waitFor();
   assert.equal(await page.locator(input).count(),0);
   assert.equal(await page.locator(to).count(),1);
   console.log('非表示、来ない、送信直前のブロック OK');
 }finally{await page.context().close()}
}
(async()=>{
  const b=await launch();
  const args=process.argv.slice(2);
  try{
    for(const [w,h] of dims)if(!args.length||args.includes(String(w)))await check(b,w,h);
    for(const n of [0,1,50])if(!args.length||args.includes(String(n)))await check(b,390,844,n);
    if(!args.length||args.includes('guard'))await guard(b);
  }finally{await b.close()}
})()
