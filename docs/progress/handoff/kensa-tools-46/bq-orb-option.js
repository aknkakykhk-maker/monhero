// オプションの「判定とコンボ」の「ダメージの玉」を画面で押す。写しの tools/mode/ に置く
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, shot }) => {
  const press=(t)=>ev(x=>{const rx=new RegExp(x),b=[...document.querySelectorAll('button')].find(e=>e.getClientRects().length&&!e.disabled&&(rx.test((e.innerText||'').replace(/\s+/g,' ').trim())||rx.test(e.getAttribute('aria-label')||'')));if(b)b.click();return b?(b.innerText||b.getAttribute('aria-label')).slice(0,30):''},t);
  for(let i=0;i<12&&!(await ev(()=>!!document.querySelector('[data-rhythm-options]')));i++){const o=await press('オプション');if(!o)await press('^(← ?)?(クエストへ|入口へ|ビートクエストへ|戻る)');await page.waitForTimeout(500);}
  await wait('[data-rhythm-options]',8000);
  await ev(()=>document.querySelector('[data-rbto-more]')?.click());await page.waitForTimeout(400);
  await ev(()=>document.querySelector('[data-rbto-shelf="judge"]')?.click());await page.waitForTimeout(500);
  const row=()=>ev(()=>{const e=document.querySelector('[data-rbto-row="ダメージの玉"]');if(!e)return null;e.scrollIntoView({block:'center'});const b=e.querySelector('[role="switch"]'),r=e.getBoundingClientRect();return{on:b&&b.getAttribute('aria-checked'),l:Math.round(r.left),r:Math.round(r.right),W:innerWidth,t:Math.round(r.top),b:Math.round(r.bottom),H:innerHeight,cut:b&&b.scrollWidth>b.clientWidth+1,prev:e.previousElementSibling?.dataset.rbtoRow}});
  const a=await row();must(a&&a.on==='true'&&a.l>=0&&a.r<=a.W&&!a.cut,'行が「判定とコンボ」に出る・初めはON '+JSON.stringify(a));await shot('opt-on');
  const n0=await ev(()=>localStorage.getItem(RHYTHM_SETTINGS_KEY));
  await ev(()=>document.querySelector('[data-rbto-row="ダメージの玉"] [role="switch"]').click());await page.waitForTimeout(300);
  must((await row()).on==='false','押すとOFF');must(await ev(x=>localStorage.getItem(RHYTHM_SETTINGS_KEY)===x,n0),'保存を押すまで残さない');await shot('opt-off');
  await ev(()=>document.querySelector('[data-rhythm-options-save]').click());await page.waitForTimeout(700);
  must(await ev(()=>JSON.parse(localStorage.getItem(RHYTHM_SETTINGS_KEY)||'{}').questOrb===false),'保存するとOFFが残る');
});
