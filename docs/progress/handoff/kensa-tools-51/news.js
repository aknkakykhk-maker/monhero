// news.js <場合> : お知らせの既読の保存(mh_changelog_read_v1)が、いつ・何が変わるかを1手ずつ見る。数(ホーム・NEW・各タブ)と札の枚数も自分で数える
//  場合: many(30件ほど) / few(3件ほど) / none(既読キー無し・前の既読あり) / broken(壊れた値)
const L=require('./lib');const OUT=process.env.OUT,C=process.argv[2]||'many',LAND=process.argv[3]==='yoko';
(async()=>{const o=await L.start({view:LAND?{width:844,height:390}:{width:390,height:844}});
 const today=new Date(Date.now()+5*3600e3).toISOString().slice(0,10);
 const v={many:{v:1,base:'2026-12-24 00:00',ids:['zz-mukashi-no-id']},few:{v:1,base:'2026-12-27 08:00',ids:['zz-mukashi-no-id']},broken:'こわれた'}[C];
 await L.seed(o.ctx,1,{...(v?{mh_changelog_read_v1:v}:{}),mh_login_bonus_last_v1:today});
 const p=await o.ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));
 await L.home(p,o.url);await p.evaluate(()=>clearInterval(window.__iv));
 const raw=()=>p.evaluate(()=>localStorage.getItem('mh_changelog_read_v1'));const J=s=>{try{return JSON.parse(s);}catch(e){return null;}};
 const diff=(a,b)=>{const x=J(a)||{},y=J(b)||{};return {base同じ:x.base===y.base,足した:(y.ids||[]).filter(i=>!(x.ids||[]).includes(i)).length,消えた:(x.ids||[]).filter(i=>!(y.ids||[]).includes(i)).length,形:Object.keys(y).join()};};
 const want=()=>p.evaluate(()=>{const r=changelogReadNormalize(JSON.parse(localStorage.getItem('mh_changelog_read_v1')));const s=new Set(r.ids),pins=new Set(changelogPinnedEntries().map(e=>e.id)),now=Date.now();
  const of=t=>changelogEntriesOfTab(t).filter(e=>!pins.has(e.id)&&!e.minor&&!s.has(e.id)&&(CHANGELOG_OUT_AT.get(e.id)||'')>r.base);const ev=[...pins].filter(i=>!s.has(i));
  const key=e=>newsPinned(e,now)?e.id:newsPlayOf(e);const u=of('update'),i=of('issue');return {件:u.length+i.length+ev.length,更新:new Set(u.map(key)).size,不具合:new Set(i.map(key)).size,イベント:ev.length,全部:new Set([...u,...i].map(key)).size+ev.length};});
 const seen=()=>p.evaluate(()=>{const n=(q,k)=>{const e=document.querySelector(q);return e?+e.dataset[k]:0;};const by={};document.querySelectorAll('.mh-changelog-tabs button').forEach(b=>{const e=b.querySelector('em');by[b.innerText.replace(/\s|\d|\+/g,'')]=e?+(e.innerText.replace(/\D/g,'')):0;});return {タブ:by,札:document.querySelectorAll('[data-news-item="new"]').length+[...document.querySelectorAll('[data-news-key^="e:"] .mhn-new')].length};});
 const homeN=()=>p.evaluate(()=>{const e=document.querySelector('em[data-changelog-entry-count]');return e?+e.dataset.changelogEntryCount||e.innerText:0;});
 const r0=await raw();console.log(C,'起動後の保存',(r0||'').slice(0,90),'ホームの丸',await homeN(),'自分で数えた',JSON.stringify(await want()));
 const openNews=async()=>{await p.evaluate(()=>{const e=document.querySelector('em[data-changelog-entry-count]');const b=(e&&e.closest('button'))||[...document.querySelectorAll('button')].find(b=>b.getClientRects().length&&/お知らせ/.test(b.innerText+(b.getAttribute('aria-label')||'')));b.click();});await p.waitForSelector('.mh-changelog-tabs');await p.waitForTimeout(700);};
 await openNews();const r1=await raw();console.log('開いただけ',JSON.stringify(diff(r0,r1)),'同じ字',r0===r1,JSON.stringify(await seen()));await p.screenshot({path:`${OUT}/news-${C}-${LAND?'yoko':'tate'}-1.png`});
 for(const t of ['更新情報','イベント','不具合情報']){const a=await raw();await p.evaluate(t=>[...document.querySelectorAll('.mh-changelog-tabs button')].find(b=>b.innerText.includes(t)).click(),t);await p.waitForTimeout(250);const b=await raw();console.log('タブ',t,JSON.stringify(diff(a,b)));}
 {const a=await raw();const s=await p.evaluate(()=>[...document.querySelectorAll('.mh-changelog-tabs button')].some(b=>/NEW/.test(b.innerText)&&(b.click(),1)));await p.waitForTimeout(300);console.log('NEWへ戻る',s,JSON.stringify(diff(a,await raw())),JSON.stringify(await seen()));}
 // 遊びの札を全部ひらく(題は押さない)
 {const a=await raw();const n=await p.evaluate(async()=>{let n=0;for(let k=0;k<30;k++){const b=[...document.querySelectorAll('[data-news-fold][aria-expanded="false"]')];if(!b.length)break;for(const x of b){x.click();n++;await new Promise(r=>setTimeout(r,20));}}return n;});await p.waitForTimeout(200);console.log('札・直した所・前の更新を全部ひらいた',n,JSON.stringify(diff(a,await raw())),'同じ字',a===await raw());}
 // 題を1つずつ押す: 1回につき、その1件だけ増えるか
 let bad=[],cnt=0;const ids=await p.evaluate(()=>[...document.querySelectorAll('[data-news-id]')].filter(e=>e.querySelector('.mhn-new')).map(e=>e.dataset.newsId));
 for(const id of ids.slice(0,40)){const a=J(await raw());await p.evaluate(id=>{const e=[...document.querySelectorAll('[data-news-id]')].find(e=>e.dataset.newsId===id);e.querySelector('[data-changelog-toggle],button').click();},id);await p.waitForTimeout(40);const b=J(await raw());const add=b.ids.filter(i=>!a.ids.includes(i)),del=a.ids.filter(i=>!b.ids.includes(i));if(add.length!==1||add[0]!==id||del.length||a.base!==b.base)bad.push([id,add,del]);cnt++;if(cnt===Math.min(5,ids.length)){const w=await want(),s=await seen();console.log('5つ押した所',JSON.stringify(w),JSON.stringify(s));}}
 console.log('題を押した',cnt,'/ NEWの題',ids.length,'1件だけでない',JSON.stringify(bad.slice(0,3)));
 const rr=await raw();await p.evaluate(()=>{const b=document.querySelector('[data-mh-back].mh-dialog-close,.mh-dialog-close');b.click();});await p.waitForTimeout(500);console.log('閉じた',JSON.stringify(diff(rr,await raw())),'ホームの丸',await homeN(),JSON.stringify(await want()));
 if(process.env.MULTI!=='0'){await p.goto('about:blank');await L.home(p,o.url);await p.evaluate(()=>clearInterval(window.__iv));const z=await raw();const a=J(rr),b=J(z);console.log('開き直した ホームの丸',await homeN(),JSON.stringify(await want()),'昔の印',b.ids.includes('zz-mukashi-no-id'),'消えた',a.ids.filter(i=>!b.ids.includes(i)).length);
  await openNews();await p.evaluate(()=>{const b=document.querySelector('[data-news-read-all]');b&&b.click();});await p.waitForTimeout(300);await p.evaluate(()=>{const b=document.querySelector('[data-news-read-all-yes]');b&&b.click();});await p.waitForTimeout(400);console.log('全部見た事に',JSON.stringify(await want()),(await raw()).slice(0,120));}
 console.log('エラー',JSON.stringify([...new Set(errs)].slice(0,3)));await o.close();})().catch(e=>{console.log('NG',C,String(e).slice(0,500));process.exit(1);});
