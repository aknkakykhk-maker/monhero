// 置き手紙のオフライン検証。通信は外へ出さず、画面・画像は手元の配信物、相手は架空。
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {launch,local,home,root}=require('./mail-life');
const {friends}=require('./friends');
const dims=[[390,844],[320,568],[844,390],[1000,1240]];
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'monhero-mail-'));
console.log('撮影先',dir);
fs.mkdirSync(dir,{recursive:true});
async function start(browser,w=390,h=844,count=10,config={}){
  const page=await local(browser,w,h,'daily');
  const db=await friends(page,count,config);
  const tap=(s)=>page.locator(s).first().click({timeout:4200});
  const shot=async(name)=>{
    await page.waitForTimeout(340);
    await page.evaluate(()=>document.fonts.ready);
    await page.screenshot({path:path.join(dir,'C-'+name+'-'+w+'x'+h+'.jpg'),quality:91});
  };
  try{
    await home(page);
    await tap('[data-home-assistant-life]');
    await tap('[data-alu-tab="visit"],[data-assistant-life-icon="visit"]:visible,.alu-tabs button:has-text("フレンド")');
    await page.locator('[data-assistant-life-visit-go]').first().waitFor();
    if(count)await page.locator('[data-alf-house]').first().waitFor();
    await page.waitForTimeout(420);
    assert.equal(await page.locator('[data-alf-house]').count(),count);
    return {db,page,tap,shot};
  }catch(e){
    await shot('failed');
    console.log(await page.evaluate(()=>document.querySelector('[data-assistant-life-screen]')?.innerText.slice(0,300)));
    console.log(await page.evaluate(()=>[typeof ALF_STORE,typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS.assistantLifeFriend]));
    throw e;
  }
}
async function before(browser,w,h,count){
  const {page,db,tap,shot}=await start(browser,w,h,count);
  try{
    if(count===10) await shot('before-list');
    if(count>0){
      await tap('[data-assistant-life-visit-open="notes"]');
      if(count===10) await shot('before-read');
      await tap('[data-alu-sheet-close]');
      await tap('[data-assistant-life-visit-go]');
      await tap('[data-alf-visit-leave]');
      if(count===10) await shot('before-write');
      await tap('[data-alf-word="1"]');
      await page.locator('[data-alf-visit-note="done"]').waitFor();
      await tap('[data-alf-visit-close]');
      assert.equal(db.posts.length,1);
    }
    console.log('前',w,h,count,'人',db.posts.length,'通');
  }catch(e){await shot('failed');throw e}
  finally{await page.context().close()}
}
module.exports={start,dims};
if(require.main===module)(async()=>{
  const b=await launch();
  try{
    for(const [w,h] of dims)await before(b,w,h,10);
    for(const n of [0,1,50])await before(b,390,844,n);
  }finally{await b.close()}
})()
