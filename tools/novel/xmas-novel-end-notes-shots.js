#!/usr/bin/env node
// 事件簿「綴じた結末」の解説(2026-11-30)の止め絵を撮る。縦・横・PC で、見た結末の窓 →「解説を読む」→ 閉じたあと。
//   真エンドの前(追記は伏せる)と、真エンドのあと(追記が出る)の2通り。名前はネタバレになるので窓の名前だけ仮の文にする
// 使い方: NODE_PATH=$(npm root -g) node tools/novel/xmas-novel-end-notes-shots.js <出力ディレクトリ>
const { passTitle } = require('../boot/pass-boot');
const fs=require('fs'),path=require('path'),http=require('http'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');
const OUT=process.argv[2];fs.mkdirSync(OUT,{recursive:true});const PORT=8000+Math.floor(Math.random()*900);
const ctx={};vm.createContext(ctx);vm.runInContext(fs.readFileSync(ROOT+'/monster-hero/src/parts/79-xmas-novel-script.jsx','utf8')+'\nthis.S=XMAS_NOVEL_SCRIPT;',ctx);
const where=(id)=>{for(const sc of ctx.S.scenes){const i=(sc.rows||[]).findIndex(r=>r.id===id);if(i>=0)return{scene:sc.id,idx:i};}};
const SEEN=['END-G','END-N','END-A2','END-X1','END-X2','END-X6','END-M1','END-M4','END-O','END-O2','END-O3','END-O4','END-PD1','END-PM1','END-I3','END-T1'];
const a2=where('A2');const read=where('3-1-5')||{scene:'C3-1',idx:3};
const cur={scene:read.scene,idx:read.idx,flags:{f_A1:1},clues:[],ans:{},panel:{}};
const route={v:1,seeded:1,back:null,at:{'A2|1':{scene:a2.scene,idx:a2.idx,flags:{f_A1:1},clues:['c1','c2'],ans:{},panel:{}}}};
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.PNG':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.svg':'image/svg+xml'};
const serve=()=>new Promise((r)=>{const s=http.createServer((req,res)=>{const f=path.join(ROOT,decodeURIComponent(req.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(res);});s.listen(PORT,()=>r(s));});
const hide=async(page)=>page.evaluate(()=>{document.querySelectorAll('[data-xmas-novel-ending-file] .nm').forEach(n=>n.textContent='「（エンドの名前）」');});
(async()=>{const {chromium}=require('playwright');const server=await serve();const browser=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});let bad=0;
const open=async(vp,seen=SEEN)=>{const page=await(await browser.newContext({viewport:vp,hasTouch:true,isMobile:true,deviceScaleFactor:2})).newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e)));
await page.route(/supabase\.co/,(route)=>route.fulfill({status:200,contentType:'application/json',body:'[]'}));
await page.addInitScript(([seed,rt])=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));put('mh_breeder_name','検査ブリーダー');put('mh_breeder_icon','🐣');put('mh_onboarded',true);put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);put('mh_masu_migrated',true);put('mh_inherited_unique_level_compensation_v1',true);put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_first_battle_done_v1',true);put('mh_xmas_novel_v1',seed);put('mh_xmas_novel_route_v1',rt);},[{cur,endings:seen,endAt:Object.fromEntries(seen.map(e=>[e,'2026-12-03T12:15:00.000Z']))},route]);
await page.addInitScript(seeds.eventStorySeed());await page.addInitScript(seeds.updateNoticeSeed());await page.addInitScript(seeds.loginBonusDoneSeed());await page.addInitScript(seeds.oneTimeNoticeSeed());
await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
await page.getByRole('button',{name:'TAP TO START'}).click({timeout:60000});await passTitle(page, {timeout:30000});
await page.getByRole('button',{name:'モンヒロバトル',exact:true}).waitFor({timeout:30000});
await page.evaluate(()=>openXmasNovel({force:true,playerName:'テスト'}));await page.waitForTimeout(1500);return {page,errors};};
const shot=async(page,n)=>{await page.waitForTimeout(700);await page.screenshot({path:`${OUT}/${n}.jpg`,type:'jpeg',quality:84});console.log('撮った',n);};
const PRE=SEEN.filter((e)=>e!=='END-G');
const VPS=[['portrait',{width:390,height:844}],['landscape',{width:844,height:390}],['pc',{width:1280,height:800}]];
for(const [name,vp] of VPS){for(const [tag,seen] of [['before-G',PRE],['after-G',SEEN]]){
 const {page,errors}=await open(vp,seen);await page.locator('[data-xmas-novel-endings]').click();await page.waitForTimeout(500);
 await page.locator('[data-xmas-novel-ending="END-X1"][data-seen]').click();await hide(page);await shot(page,`${name}-${tag}-1-file`);
 await page.locator('[data-xmas-novel-ending-note-open]').click();await hide(page);await shot(page,`${name}-${tag}-2-note`);
 const st=await page.evaluate(()=>{const n=document.querySelector('[data-xmas-novel-ending-note]');const f=document.querySelector('[data-xmas-novel-ending-file]').getBoundingClientRect();return {after:!!document.querySelector('[data-xmas-novel-ending-note-after]'),fileTop:Math.round(f.top),fileBottom:Math.round(f.bottom),h:innerHeight,overflowX:document.documentElement.scrollWidth>innerWidth};});
 console.log(name,tag,JSON.stringify(st));if((tag==='after-G')!==st.after||st.fileTop<0||st.fileBottom>st.h){bad++;console.log('NG 追記か窓の収まり');}
 await page.locator('[data-xmas-novel-ending-note-close]').click();await hide(page);await shot(page,`${name}-${tag}-3-closed`);
 if(!await page.locator('[data-xmas-novel-replay]').count()){bad++;console.log('NG 閉じたあと調書へ戻らない');}
 // まだ見ていない結末の窓には解説の札が無い
 await page.getByRole('button',{name:'やめる'}).click();await page.waitForTimeout(300);
 await page.locator('[data-xmas-novel-ending="END-X3"][data-hint]').click();await page.waitForTimeout(300);
 if(await page.locator('[data-xmas-novel-ending-note-open]').count()){bad++;console.log('NG まだの窓に解説');}
 if(errors.length){bad++;console.log('NG',errors[0]);} await page.context().close();}}
await browser.close();server.close();console.log(bad?`NG ${bad}`:'OK: 解説の止め絵');process.exit(bad?1:0);})();
