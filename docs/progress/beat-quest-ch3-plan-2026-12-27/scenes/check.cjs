// リポジトリの画像とこの見本だけを手元で配信。ゲームの起動・外部への接続なし。
'use strict';
const assert = require('node:assert/strict');
const {chromium,webkit} = require('../../../../tools/node_modules/playwright');
const {serve,sceneDir} = require('./serve.cjs');
async function run(fn) {
  await new Promise(resolve => serve.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:' + serve.address().port;
  const browser = process.argv.includes('--webkit')
    ? await webkit.launch({executablePath:process.env.WEBKIT || undefined}) : await chromium.launch({executablePath:process.env.CHROMIUM || undefined});
  const failures = [];
  async function load(episode, width, height, options={}) {
    const page = await browser.newPage({viewport:{width,height}, hasTouch:true, ...options});
    page.setDefaultTimeout(5000);
    page.on('pageerror', e=>failures.push(e.message));
    page.on('response', r=>{ if(r.status()>=400) failures.push(r.url()); });
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(origin+'/')) return route.continue();
      failures.push(url);
      return route.abort();
    });
    await page.goto(origin+'/'+sceneDir+'/'+episode+'.html');
    return page;
  }
  try {
    await fn(load);
    assert.deepEqual(failures,[]);
  } finally {
    await browser.close();
    serve.close();
  }
}
async function check(page, view) {
  const problems = await page.evaluate(async expected => {
    const bad = [];
    const rect = e=>e.getBoundingClientRect();
    const visible = e=>rect(e).width>0 && rect(e).height>0;
    const watch = ['header button','h1','#speaker','#line','#stage .label','.status','#notes','#actions > *'];
    const items = [...document.querySelectorAll(watch.join(','))].filter(visible);
    if (document.body.dataset.view !== expected) bad.push('場面 '+document.body.dataset.view+' ≠ '+expected);
    if (document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight) bad.push('画面外');
    for (const [index,a] of items.entries()) {
      const r = rect(a), name = a.id || a.textContent;
      const zone = rect(a.closest('#stage') || a.closest('header') || a.closest('footer'));
      if (r.top < zone.top-.5 || r.bottom > zone.bottom+.5 || r.left<zone.left-.5 || r.right>zone.right+.5 ||
          a.scrollWidth>a.clientWidth+1) bad.push('はみ出し '+name);
      if (a.matches('a,button') && (r.width<44 || r.height<44)) bad.push('操作面積 '+name);
      for (const b of items.slice(index+1)) {
        const q = rect(b);
        if (Math.min(r.right,q.right)-Math.max(r.left,q.left)>1 &&
            Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1) bad.push('重なり '+name+' / '+b.textContent);
      }
    }
    for (const img of document.images) {
      await img.decode().catch(()=>bad.push('画像 '+img.src));
      if (!img.naturalWidth) bad.push('読込 '+img.src);
      if (img.classList.contains('leaf')) {
        const box = rect(img.parentNode);
        const side = Math.min(box.width,box.height);
        // 移動中は対象外。静止時に茎の先端と指の差を元絵の3％以内にする。
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const handX = box.left+box.width/2-.19*side;
          const handY = (getComputedStyle(document.querySelector('.holder')).objectPosition.includes('100%')
            ? box.bottom-.44*side : box.top+box.height/2+.06*side);
          const r=rect(img);
          if (Math.hypot(r.left+.69*r.width-handX,r.top+.31*r.height-handY) > .03*side) bad.push('茎が指先から離れた');
        }
      }
    }
    return bad;
  },view);
  assert.deepEqual(problems,[], view+' '+JSON.stringify(page.viewportSize())+' '+problems.join('、'));
}
async function verify(load) {
  const sizes = [[320,568],[568,320],[390,844],[844,390],[375,667],[667,375],[412,915],[915,412],[768,1024],[1024,768]];
  for (const [w,h] of sizes) {
    const p = await load(29,w,h,{reducedMotion:w<=390?'reduce':'no-preference'});
    const tap = async (id, state) => {await p.tap('#'+id); await check(p,state);};
    await check(p,'pack');
    await tap('confirm','pack');
    await tap('turn','pack');
    assert.match(await p.innerText('.status'),/上.*左/);
    await tap('leaf','pack');
    assert.match(await p.innerText('.status'),/上.*上/);
    await tap('confirm','gift');
    await tap('again','pack');
    await tap('leaf','pack');
    await tap('turn','pack');
    await tap('confirm','gift');
    await tap('reset','pack');
    await tap('assist','pack');
    await tap('confirm','gift');
    await p.tap('a');
    await p.waitForURL('**/30.html');
    await check(p,'wave');
    await tap('sound','wave');
    assert.equal(await p.innerText('#sound'),'音あり');
    for (const n of [2,4,6]) {
      await tap('sing','wave');
      assert.equal(await p.locator('#notes .on').count(), n);
    }
    await tap('attack','wave');
    assert.equal(await p.locator('#notes .on').count(),6);
    await tap('defend','wave');
    assert.equal(await p.locator('#notes .on').count(),8);
    await tap('defend','wave');
    await tap('attack','quiet');
    await tap('place','return');
    await tap('confirm','return');
    await tap('turn','return');
    await p.setViewportSize({width:h,height:w});
    await check(p,'return');
    assert.match(await p.innerText('.status'),/左/);
    await tap('turn','return');
    await p.setViewportSize({width:w,height:h});
    await tap('confirm','open');
    await tap('close','closed');
    await tap('reopen','again');
    await tap('keys','path');
    for (let i=1;i<=7;i++) {
      assert.equal(await p.locator('.rung').count(),i);
      await tap('step',i===7?'finish':'path');
    }
    await tap('again','wave');
    for (let n=0;n<3;n++) await p.tap('#sing');
    await p.tap('#defend');
    await p.tap('#attack');
    await tap('place','return');
    await tap('assist','return');
    await tap('confirm','open');
    await tap('reset','wave');
    await tap('sound','wave');
    assert.equal(await p.innerText('#sound'),'音なし');
    await p.close();
    console.log(w+'×'+h+'　両話・向きの変更・押し直し 合格');
  }
  const p = await load(29,390,844);
  await p.focus('#turn');
  await p.keyboard.press('Enter');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Space');
  await p.focus('#confirm');
  await p.keyboard.press('Enter');
  await check(p,'gift');
  await p.close();
  console.log('キーボード操作 合格');
  const rotations = await load(29,390,844,{reducedMotion:'reduce'});
  await rotations.evaluate(()=>{
    // 箱を0～3回、薬草だけを0～3回。まずそのまま閉じ、失敗したら補助で必ず閉じられる。
    for (let b=0;b<4;b++) for (let s=0;s<4;s++) {
      document.querySelector('#reset').click();
      for(let i=0;i<b;i++) document.querySelector('#turn').click();
      for(let i=0;i<s;i++) document.querySelector('#leaf').click();
      document.querySelector('#confirm').click();
      const complete = b===1 && s===1;
      if ((document.body.dataset.view==='gift')!==complete) throw Error('向きの判定 '+b+'、'+s);
      if (!complete) {
        document.querySelector('#assist').click();
        document.querySelector('#confirm').click();
        if(document.body.dataset.view!=='gift') throw Error('おまかせ '+b+'、'+s);
      }
    }
  });
  await rotations.close();
  console.log('向き16通りとおまかせ 合格');
}
module.exports = {run, check};
if (require.main === module) run(verify).catch(e=>{console.error(e);process.exit(1);});
