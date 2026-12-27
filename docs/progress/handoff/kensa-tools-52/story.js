// story.js <幅x高さ> <お話のid,…>: 小さい画面で、お話の台詞の字が箱やボタンで切れていないかを、全部のページで測る(ROOT=<写し> OUT=<置き場>)
const L=require('./lib');
(async()=>{const [w,h]=process.argv[2].split('x').map(Number);const o=await L.start({view:{width:w,height:h}});await L.seed(o.ctx,3);
 await o.ctx.route(/\/(game\/60-app|game-system\.compiled)[^/]*\.js/,async r=>{const res=await r.fetch();let b=await res.text();b=b.replace(/const claimGiftIds\s*=\s*async/,m=>`window.__APP=(code)=>eval(code);${m}`);await r.fulfill({response:res,body:b})});
 const p=await o.ctx.newPage();await L.home(p,o.url);await p.evaluate(()=>clearInterval(window.__iv));
 for(const id of process.argv[3].split(',')){let bad=0,n=0,max=0,ex='';
  await p.evaluate(id=>window.__APP('setEventReplay')({id,step:0,live:false,opened:true}),id);await p.waitForTimeout(1500);
  const t0=Date.now();for(let i=0;i<70&&Date.now()-t0<25000;i++){const r=await p.evaluate(()=>{const el=document.querySelector('[data-event-story]');if(!el)return null;const box=[...el.querySelectorAll('[data-story-line-box]')].pop();if(!box)return {over:0};const btn=el.querySelector('[data-story-buttons]').getBoundingClientRect();
    const rg=document.createRange();rg.selectNodeContents(box);const rs=[...rg.getClientRects()].filter(r=>r.height>4&&r.width>4);const bot=Math.max(...rs.map(r=>r.bottom));let clip=btn.top;for(let e=box;e&&e!==el;e=e.parentElement){if(getComputedStyle(e).overflowY!=='visible')clip=Math.min(clip,e.getBoundingClientRect().bottom);}return {over:Math.round(bot-clip),txt:box.innerText.replace(/\s+/g,' ').slice(0,60),last:/閉じる/.test(el.querySelector('[data-story-buttons]').innerText)};});
   if(!r)break;n++;if(r.over>1){bad++;if(r.over>max){max=r.over;ex=r.txt;await p.screenshot({path:process.env.OUT+'/cut-'+process.env.ROOT.slice(-2)+'.png'});}}
   await p.evaluate(()=>{const b=document.querySelectorAll('[data-story-buttons] button');b.length&&b[b.length-1].click();});await p.waitForTimeout(170);}
  if(bad)await p.screenshot({path:process.env.OUT+'/story-'+id+'-'+w+'.png'});console.log(process.env.ROOT.slice(-2),w+'x'+h,id,'見た',n,'切れた',bad,'最大',max,ex);
  await p.evaluate(()=>window.__APP('setEventReplay')(null));await p.waitForTimeout(400);}
 await o.close();})().catch(e=>{console.log('NG',String(e).slice(0,300));process.exit(1)});
