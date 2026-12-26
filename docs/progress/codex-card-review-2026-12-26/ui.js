// node ui.js <ビルド済みリポジトリ> <記録先> deck|match|market
// オフラインの一時プロファイルに手元の配信物を渡す。通信を転送しない。
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const site = 'http://localhost/';
async function launch(root, width, height) {
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND','--proxy-server=http://127.0.0.1:1','--disable-quic']});
 const context = await browser.newContext({viewport: {width,height},isMobile:true, hasTouch:true,locale:'ja-JP',serviceWorkers:'block',offline:true});
 let blocked=0;
 await context.routeWebSocket('**/*', ws=>ws.close());
 await context.route('**/*',async r=>{
   const url = new URL(r.request().url());
   if (url.origin+'/'!==site) { blocked++; return r.abort() }
   const file = path.resolve(root, '.'+decodeURIComponent(url.pathname));
   if (!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()) return r.fulfill({status:404,body:''});
   return r.fulfill({path:file});
 });
 const page = await context.newPage();
 page.on('pageerror',e=>console.log('ページ例外', e.message.slice(0,150)));
 page.setDefaultTimeout(4000);
 return {browser,context,page,blocked:()=>blocked};
}
async function audit(page){
 return page.evaluate(()=>{
   const geometries=[];
   const width=innerWidth, height=innerHeight;
   for (const el of document.querySelectorAll('button,[role=button],input')){
     const {x,y,width:w,height:h}=el.getBoundingClientRect();
     if(w<=0||h<=0||y>=height||x>=width||x+w<=0||y+h<=0||getComputedStyle(el).visibility==='hidden')continue;
     const tag=(el.getAttribute('aria-label')||el.title||el.innerText||el.placeholder||'').replace(/\s+/g,' ').slice(0,32);
     const stack=document.elementsFromPoint(x+w/2,y+h/2);
     const front=stack.find(e=>e===el||el.contains(e));
     const flags=[
        x<-.75||x+w>width+.75?'左右':null,
        y<-.75||y+h>height+.75?'上下':null,
        !el.disabled && (!front || front!==stack[0])?'中心不可':null,
        el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1?'内容超過':null
     ].filter(Boolean);
     if(flags.length)geometries.push([tag,flags.join('・'),...[x,y,w,h].map(Math.round)]);
   }
   return {width,height,scrollWidth:document.documentElement.scrollWidth,geometries};
 });
}
async function openCard(page,isMarket) {
 await page.goto('http://localhost/monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:90000});
 await page.waitForFunction(()=>typeof CardBattleScreen==='function',null,{timeout:50000});
 await page.evaluate(market=>{
  const div=document.createElement('div');
  if(market) div.className="mh-app";
  div.style.cssText='position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;background:#0f172a;color:#fff';
  document.body.appendChild(div);
  const Wrap=()=>{
    const [screen,onNavigate]=React.useState('CARD_TOP');
    const [shop,showShop]=React.useState(false), [state,change]=React.useState({point:400,collection:{},pity:{}});
    const [pack,showPack]=React.useState(null);
    const db=CARD_BATTLE_DATA;
    if(pack)return React.createElement(CardPackOpen,{db,result:pack,onDone:()=>showPack(null)});
    if(shop)return React.createElement(BreederMarketScreen,{
      gold:0,breederPoints:0,ownedItems:{},isItemOwned:()=>false,initialSection:'card',onBack:()=>showShop(false),
      cardShop:{...state,busy:false,onBuyPack:(packId,n)=>{
        const result=cardBuyPacks(db,packId,n,state,Math.random);
        if(!result)throw Error('パック選択を確認してください');
        change(result);showPack({...result,packId});
      }}
    });
    return React.createElement(CardBattleScreen,{screen,onNavigate,onOpenMarket:()=>showShop(true),debug:false,onBgm:()=>{},onExit:()=>{}});
  };
  ReactDOM.createRoot(div).render(React.createElement(Wrap));
 },isMarket);
}

const repo=path.resolve(__dirname,'../../..'),root=path.resolve(process.argv[2]||repo);
const run=process.argv[4]||'deck';
if(!['deck','match','market'].includes(run)) throw Error('deck / match / market を指定してください');
const folder=path.resolve(process.argv[3]||'shots',run);
fs.mkdirSync(folder,{recursive:true});
async function play(width,height){
 const {browser,page:p,blocked}=await launch(root,width,height);
 p.setDefaultTimeout(7500);
 const sel=k=>p.locator('[data-card-'+k+']').first(),btn=name=>p.getByRole('button',{name}).first();
 const tap=k=>sel(k).tap(), wait=t=>p.waitForTimeout(t);
 const log=(...a)=>console.log(width,...a);
 const shots=new Set();
 const snap=async k=>{
   if(shots.has(k))return;
   shots.add(k);
   await wait(280);
   const info=await audit(p);
   log(k,info.width,info.height,info.scrollWidth);
   const f=path.join(folder,width+'-'+k);
   fs.writeFileSync(f+'.json',JSON.stringify({...info,text:(await p.locator('body').innerText()).slice(-1400)}));
   await p.screenshot({path:f+'.png',timeout:10000});
 };
 const pack=async label=>{
   await sel('pack-open').waitFor({timeout:18000});
   await snap(label+'前');
   if(await sel('pack-skip').count())await tap('pack-skip');
   else await require(path.join(repo,'tools/card/lib/starter-open-pass.js'))(p);
   if(await sel('pack-open').count()){
     await sel('pack-done').waitFor({timeout:16000});
     await snap(label+'後');
     await tap('pack-done');
   }
 };
 try{
   await openCard(p,run==='market');
   await sel('kit="powerful"').waitFor();
   await snap('01選択');
   await tap('kit="powerful"');await snap('02決定');
   await btn(/にする$/).tap();
   await pack('03初回');
   await sel('tutor').waitFor({timeout:20000});
   if(run==='deck'){
   const hand=name=>p.locator('[data-card-hand-card]').filter({hasText:name}).first();
   for(let i=0;i<140&&!await sel('top="result"').count();i++){
     await wait(250);
     const stage=await sel('tutor').getAttribute('data-card-tutor',{timeout:700}).catch(()=>null);
     if(!stage) continue;
     const mode=await sel('battle').getAttribute('data-card-mode',{timeout:500}).catch(()=>null);
     if(!mode)continue;
     await snap('04-'+stage+'-'+mode);
     if(await sel('tutor-next').count()){await tap('tutor-next');continue}
     if(stage==='guard'&&mode==='guard'&&!await sel('bubble').count()){
       if(!await btn('これで守る').count())await hand('ステップ').tap();
       await btn('これで守る').tap();
     }else if((stage==='guts'||stage==='deckEnd')&&mode==='attack'){
       if(!await btn("攻撃終わり → ガッツへ").isEnabled()) continue;
       await btn('攻撃終わり → ガッツへ').tap();
     }else if(stage==='guts'&&mode==='guts'){
       await hand('キック').tap();await hand('チョップ').tap();await snap('04ガッツ');
       if(await btn(/ターン終了$/).isEnabled())await btn(/ターン終了$/).tap();
     }else if(stage==='attack'&&mode==='attack'&&await hand('パンチ').count()){
       await hand('パンチ').tap();await wait(420);
       const target=p.locator('[data-card-mon].ring-rose-400').first();
       if(await target.count())await target.tap();
     }else if(stage==='deckTurn'&&mode==='guts')if(await btn(/ターン終了$/).isEnabled())await btn(/ターン終了$/).tap();
   }
   await sel('top="result"').waitFor();
   await snap('05練習結果');
   await btn('トップへ').tap();await sel('decks').waitFor();await snap('06トップ');
   await tap('decks');await sel('deck-new').waitFor();await snap('07一覧');
   await tap('deck-new');await sel('deck-tile').waitFor();await snap('08編成');
   const tiles=p.locator('[data-card-deck-tile]');
   for(let i=0;i<3;i++)await tiles.nth(i).tap();
   await tap('deck-filter="all"');await snap('09選択');
   const count=async()=>parseInt(await sel('deck-count').innerText());
   for(let i=0;i<50&&await count()<50;i++){
     let n=await count();
     if(n===49)await snap('10不足');
     await p.locator("[data-card-deck-plus]:enabled").first().tap();
     if(n===await count())throw Error('カードを選択できません');
   }
   await snap('11完成');await tap('deck-save');
   await sel('deck-list').waitFor();await snap('12保存');
   await p.locator('[data-card-deck-list] button').first().tap();
   return;
   }
   await tap('quit');await p.locator('[data-confirm-sheet]').locator('xpath=..').getByRole('button',{name:'飛ばす'}).tap();await btn('トップへ').tap();
   if(run==='market'){
   await tap('market-open');await sel('shop').waitFor();await snap('13購入');
   await tap('shop-contents="p1"');await snap('14中身');await tap('shop-sheet-close');
   await tap('shop-buy="p1-1"');await snap('15確認');
   await btn('買って開ける').last().tap();
   await pack('16パック');
   await snap('17戻る');
   return;
   }
   await tap('cpu');await snap('18対戦');
   await tap('mode-assistant');await sel('foe="momosuke"').waitFor();await snap('19相手');
   await tap('foe="momosuke"');await tap('level="easy"');await snap('20難易度');
   await tap('start');await snap('21開始前');
   await tap('deck-pick-go');await sel('battle').waitFor({timeout:25000});await snap('22開始');
   for(let step=0;step<360;step++){
     await wait(230);
     if(await sel('top="result"').count())break;
     if(!await sel('battle').count())continue;
     const mode=await sel('battle').getAttribute('data-card-mode',{timeout:500}).catch(()=>null);
     if(!mode)continue;
     if(mode==='wait'||await sel('big').count())continue;
     await snap('23対戦'+mode);
     const hands=p.locator('[data-card-hand-card]');
     const all=await hands.evaluateAll(els=>els.map(e=>[e.innerText,!e.className.includes('opacity-45')]));
     const choose=async n=>{for(let i=0;i<Math.min(n,all.length);i++)await hands.nth(i).tap({timeout:1600})};
     try{
      if(mode==='setup'){await choose(2);await btn(/始める$/).tap()}
      else if(mode==='guard')await btn('守らない').tap({timeout:2500});
      else if(mode==='guts'){
        await choose(Math.max(0,Math.min(3,all.length-1)));await btn(/ターン終了$/).tap();
      }else if(mode==='attack'){
        let acted=false;
        for(const [i,[name,ok]] of all.entries()){
          if(!ok||!name.includes('ダメージ')||name.includes('不足'))continue;
          await hands.nth(i).tap({timeout:2000});await wait(360);
          const who=p.locator('[data-card-mon].ring-amber-300').first();
          if(await who.count())await who.tap();
          const hit=p.locator('[data-card-mon].ring-rose-400').first();
          if(await hit.count()){await hit.tap();acted=true;break}
          if(await btn(/^使う$/).count()){await btn(/^使う$/).tap();acted=true;break}
          if(await sel('big').count()){acted=true;break}
        }
        if(!acted)await btn('攻撃終わり → ガッツへ').tap({timeout:1800});
      }
     }catch(e){log(mode,e.message.slice(0,70))}
   }
   await sel('top="result"').waitFor({timeout:15000});await snap('26結果');
   log(await sel('top="result"').getAttribute('data-card-outcome'));
 }catch(e){log(e.message.slice(0,400));await snap('失敗');process.exitCode=1}
 finally{log('外部遮断',blocked());await browser.close()}
}
Promise.all([[390,844],[320,568],[844,390]].map(([w,h])=>play(w,h)));
