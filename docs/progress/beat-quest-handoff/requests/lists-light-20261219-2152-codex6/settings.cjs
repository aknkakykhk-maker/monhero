const {init,pw}=require('./h.cjs'), assert=require('node:assert/strict');
(async()=>{
 const b=await pw.webkit.launch({executablePath:process.env.WK});
 try {
  const {p,wait,tap,home,errors,missing}=await init(b,390,true);
  await p.clock.setFixedTime(new Date('2026-12-19T12:45:00.000Z'));
  async function open(){
   await home();await wait(1100);
   for(let i=0;i<24;i++){
    const more=await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/^(次へ|閉じる|確認|あとで|分かった！|OK|わかった！|受け取る|とじる|あとで読む)$/.test(b.textContent.trim()));if(x){x.click();return true}});
    if(!more)break;await wait(520)
   }
   if(await p.locator('[data-home-menu-btn]').count())await tap('[data-home-menu-btn]');
   await tap('.mh-home-settings',700);await tap('[data-open-battle-settings]');
  }
  const check=()=>p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-battle-fx-setting]')].map(e=>{
   const lamp=e.querySelector('[data-battle-fx-lamp]');
   return [e.dataset.battleFxSetting,lamp?(lamp.getAttribute('aria-pressed')==='true'?'ON':'OFF'):e.querySelector('[data-battle-fx-option][aria-pressed=true]').dataset.battleFxOption];
  })));
  const save=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mh_battle_fx_v1')));
  await open();
  const before=await check(),after={...before};
  assert.equal(Object.keys(before).length,13);
  for(const key of Object.keys(before)){
   const row='[data-battle-fx-setting="'+key+'"]';
   await tap(row+' [data-battle-fx-lamp],'+row+' [data-battle-fx-option][aria-pressed=false]',250);
   const view=await check();
   assert.notEqual(view[key],before[key]);
   after[key]=view[key];
   assert.deepEqual(view,after);
   assert.deepEqual(await save(),after);
  }
  await open();
  assert.deepEqual(await check(),after);
  assert.deepEqual(await save(),after);
  assert.deepEqual(errors,[]);
  assert.deepEqual([...missing],[]);
  console.log(JSON.stringify({before,after,restored:true},null,2));
 }finally{await b.close()}
})()
