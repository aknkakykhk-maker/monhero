const {chromium}=require('playwright');const {spawn}=require('child_process');const {quietBootSeed}=require('/home/user/monhero/tools/boot/quiet-boot-seed');const O=__dirname+'/door/';
const src=require('fs').readFileSync('/home/user/monhero/tools/boot/legacy-save-boot-check.js','utf8');const legacy=src.match(/const seedLegacy = \(\) => \{[\s\S]*?\n\};/)[0].replace('const seedLegacy =','').replace(/;$/,'');
const V={t390:[390,844],t320:[320,568],y844:[844,390]};const arts=(process.env.ARTS||'xmas').split(',');
(async()=>{const v=spawn('python3',['-m','http.server','8961'],{cwd:'/home/user/monhero',stdio:'ignore'});await new Promise(r=>setTimeout(r,800));const b=await chromium.launch();
const one=async(n,art)=>{const c=await b.newContext({viewport:{width:V[n][0],height:V[n][1]},serviceWorkers:'block'});await c.route(/supabase/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));
let hold;const gate=new Promise(r=>hold=r);await c.route(/game-system\.compiled/,async r=>{await gate;await r.continue();});
await c.addInitScript('('+legacy+')()');await c.addInitScript(quietBootSeed());await c.addInitScript(a=>{localStorage.setItem('mh_home_refresh_preview_proto','1');localStorage.setItem('mh_breeder_name','"テスト"');localStorage.setItem('mh_title_art',JSON.stringify(a));},art);
const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));const reqs=[];p.on('request',q=>{if(/images\/(ui|monsters\/mocchi|home-refresh\/ui)/.test(q.url()))reqs.push(q.url().split('/').pop());});
await p.goto('http://localhost:8961/monster-hero/index.html',{waitUntil:'commit'});await p.waitForTimeout(2500);await p.screenshot({path:O+`${n}-${art}-1static.png`});console.log(n,art,'読み込み中に取った絵',[...new Set(reqs)].join(' '));hold();
await p.locator('.mhb-start').waitFor({timeout:60000});await p.waitForTimeout(700);await p.screenshot({path:O+`${n}-${art}-2ready.png`});
if(art===arts[0]){await p.locator('.mhb-start').dispatchEvent('pointerdown');const t0=Date.now();for(let i=0;i<14;i++){const s=Date.now()-t0;await p.screenshot({path:O+`${n}-${art}-3f${String(i).padStart(2,'0')}.jpg`,type:'jpeg',quality:70});const st=await p.evaluate(()=>({home:!!document.querySelector('.mh-app'),layer:!!document.querySelector('[data-boot-door-opening]')}));process.stdout.write(`${s}${st.home?'H':'-'}${st.layer?'扉':'.'} `);if(!st.layer&&st.home)break;}
await p.waitForTimeout(600);await p.screenshot({path:O+`${n}-${art}-4home.png`});}
console.log('\n',n,art,'エラー',er.slice(0,3).join('/'),'残った写し',await p.evaluate(()=>document.querySelectorAll('.is-door,.bd-rim').length));await c.close();};
for(const a of arts)await Promise.all(Object.keys(V).map(n=>one(n,a)));await b.close();v.kill();})();
