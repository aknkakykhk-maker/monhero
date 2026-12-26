// 使い方: node gate-shoot.js <札> <見た目 ''|a|b> <WxH,...> <数の場面 n0,n1,n5,n100,nlong> [mb|room] [nav]
const R='/home/user/monhero',S='/tmp/claude-0/s/544101220259/scratchpad';
const {passTitle}=require(R+'/tools/boot/pass-boot');const fs=require('fs'),path=require('path'),http=require('http');
const {chromium}=require('playwright');const {eventStorySeed,quietBootSeed,updateNoticeSeed}=require(R+'/tools/boot/quiet-boot-seed');
const [,,tag,look,sz,scs,from='mb',mode='']=process.argv;
const M={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(R)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});
const st={life:600,pow:700,wise:400,hit:500,eva:450,tough:650};
const SP=['Mocchi','Golem','Tiger','Pixie','Suezo','Kyubi','Undine','KenshiMocchi','Snegurochka','Eiki','Ghost','Plant'];
const NM=['もちまる','いわお','','ぴくる','めだまん','','みずは','キリモチ','','えいき','',''];
const mk=(i,n)=>({id:'b'+i,species:SP[i%12],nick:n!==undefined?n:NM[i%12],colors:[],gen:1,st,techs:[],mast:[],loy:60,pop:40,lv:3+i%20,rank:'SABCD'[i%5],grade:'SABCD'[i%5]+'2',score:6000+i*90,raised:true,assists:[],titles:[],endAt:1.76e12+i*1e6});
const LONG=['オリヒメノヨゾラ','モンスターヒーロ','シロクロハッピー','ウルトラゴーレム','キラキラピクシー'];
const N={n0:[0,0],n1:[1,0],n3:[3,2],n5:[5,4],n100:[100,100],nlong:[5,5]};
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port;const b=await chromium.launch();
await Promise.all(sz.split(',').flatMap(z=>scs.split(',').map(async sc=>{const [w,h]=z.split('x').map(Number);const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,hasTouch:!process.env.NOTOUCH,serviceWorkers:'block'});const p=await c.newPage();p.setDefaultTimeout(20000);
 const id=`${tag}-${from}-${w}-${sc}`;p.on('pageerror',e=>console.log(id,'ERR',String(e).slice(0,200)));
 try{const [n,k]=N[sc];const mons=Array.from({length:n},(_,i)=>mk(i,sc==='nlong'?LONG[i]:undefined));
 if(process.env.COACH&&mons.length)mons[mons.length-1].coach=process.env.COACH;const mem=Array.from({length:Math.min(k,30)},(_,i)=>({species:SP[(i*5+3)%12],nick:sc==='nlong'?LONG[i%5]:NM[(i*5+3)%12],rank:'ABCSD'[i%5]}));
 const as=Array.from({length:k},(_,i)=>({...mk((i*5+3)%12+200*(i+1)*12,mem[i%30].nick),species:SP[(i*5+3)%12],id:'as'+i,keep:{from:i%2?'farewell':'fuse',at:1+i}}));
 const data={mh_monsuc_beta_v1:{v:1,seen:{open:1}},mh_monsuc_box_v1:{v:1,cap:100,mons,memory:mem},mh_monsuc_assist_v1:{v:1,cap:100,mons:as},mh_monsuc_meta_v1:{v:1,runs:3,retired:1,items:{},seen:{},...(process.env.AID?{aid:process.env.AID,lastAid:process.env.AID}:{}),team:[null,null,null,null,null,null]}};
 await p.addInitScript(({data,look})=>{window.__MM_GATE=look;const set=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v))};set('mh_breeder_name','検査ブリーダー');set('mh_breeder_icon','🐣');['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1'].forEach(k=>set(k,true));for(const k in data)set(k,data[k])},{data,look});
 for(const x of [quietBootSeed(),updateNoticeSeed(),eventStorySeed()])await p.addInitScript(x);
 await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());
 await p.goto(`http://localhost:${port}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
 await p.getByRole('button',{name:'TAP TO START'}).click({timeout:90000});await passTitle(p,{timeout:30000});
 await p.locator('[data-home-monhero-success]').waitFor({state:'attached'});await p.waitForTimeout(800);
 if(from==='mb')await p.evaluate(()=>msxOpenBox());else{await p.locator('[data-home-monhero-success]').dispatchEvent('click');await p.waitForSelector('.msx[data-msx-view="home"]');await p.waitForTimeout(1500);await p.evaluate(()=>{const e=[...document.querySelectorAll('.msx button')].find(b=>/ランキング/.test(b.innerText));e.click()})}
 await p.waitForSelector('[data-monsuc-rank-hero]');if(process.env.CSS)await p.evaluate(t=>{const s=document.createElement('style');s.textContent=t;document.body.appendChild(s)},fs.readFileSync(process.env.CSS,'utf8'));await p.waitForTimeout(1800);
 await p.screenshot({path:`${S}/shots/${id}.png`});
 console.log(id,JSON.stringify(await p.evaluate(()=>{const g={top:0,bottom:0};const V=innerHeight,W=innerWidth;const out=[],small=[],cut=[];document.querySelectorAll('.msx *').forEach(e=>{const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).visibility==='hidden')return;const own=[...e.childNodes].some(x=>x.nodeType===3&&x.nodeValue.trim());if(own){const t=e.textContent.trim().slice(0,14);if(r.right>W+1||r.left<-1||r.bottom>V+1)out.push(t);if(parseFloat(getComputedStyle(e).fontSize)<10)small.push(t);if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible')cut.push(t)}});const btn=[...document.querySelectorAll('.msx button')].filter(e=>e.getBoundingClientRect().width).map(e=>{const r=e.getBoundingClientRect();return[(e.innerText||e.getAttribute('aria-label')||'').replace(/\s+/g,' ').slice(0,16),r.left|0,r.top|0,r.width|0,r.height|0].join('|')});return{html:document.documentElement.dataset.mhRefresh,gate:[g.top|0,g.bottom|0],out,small,cut,btn:btn.slice(0,14)}})));
 if(mode==='nav'&&N[sc][0]){await p.locator('[data-msx-mg-mon]').first().click();await p.waitForSelector('[data-msx-mm="detail"]');await p.waitForTimeout(700);await p.screenshot({path:`${S}/shots/${id}-detail.png`});await p.locator('.v-hd [data-mh-back]').click({timeout:4000}).catch(async()=>{await p.getByRole('button',{name:'閉じる'}).last().click()});await p.waitForTimeout(600);console.log(id,'戻った先',await p.evaluate(()=>document.querySelector('[data-msx-mm]').dataset.msxMm))}
 }catch(e){console.log(id,'NG',String(e).slice(0,300));await p.screenshot({path:`${S}/shots/${id}-ng.png`}).catch(()=>{})}
 await c.close()})));await b.close();srv.close()})();
