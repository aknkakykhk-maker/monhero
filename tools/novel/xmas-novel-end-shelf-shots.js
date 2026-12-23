#!/usr/bin/env node
// 事件簿「綴じた結末」(r1126-115 追記23・追記26 F1)の止め絵を撮る。起動画面から開く・まだの頁の窓・飛ぶ前の窓・飛んだあと・読んでいる途中の≡から開く・栞の頁の窓・閉じたあと・横。
//   見た結末16個(緑の栞を1本持つ)と、第二章の分かれ道の記録を保存に入れて開く。名前はネタバレになるので窓の名前だけ仮の文にする
// 使い方: NODE_PATH=$(npm root -g) node tools/novel/xmas-novel-end-shelf-shots.js <出力ディレクトリ>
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
const vp={width:390,height:844};
// 1 起動画面から
{const {page,errors}=await open(vp);await shot(page,'01-title-menu');await page.locator('[data-xmas-novel-endings]').click();await shot(page,'02-title-open');
 const m=await page.evaluate(()=>{const b=document.querySelector('.mh-nve-body');const l=b.lastElementChild;return {fits:b.scrollHeight<=b.clientHeight,sh:b.scrollHeight,ch:b.clientHeight,bottom:Math.round(l.getBoundingClientRect().bottom)};});console.log('長さ',JSON.stringify(m));
 await page.locator('[data-xmas-novel-ending="END-X3"][data-hint]').click();await shot(page,'02b-title-hint');await page.getByRole('button',{name:'閉じる'}).click();await page.waitForTimeout(300);
 await page.locator('[data-xmas-novel-ending="END-X1"]').click();await hide(page);await shot(page,'03-title-jump');
 // 飛ぶ
 await page.locator('[data-xmas-novel-ending-jump]').click();await page.waitForTimeout(2500);const row=await page.evaluate(()=>{const r=document.querySelector('[data-xmas-novel]');return r&&r.getAttribute('data-xmas-novel');});console.log('飛んだあと',row);await shot(page,'04-title-jumped');
 if(errors.length){bad++;console.log('NG',errors[0]);} await page.context().close();}
// 2 読んでいる途中から
{const {page,errors}=await open(vp);await page.locator('[data-xmas-novel-continue]').click();await page.waitForTimeout(3500);
 await page.locator('[data-xmas-novel-menu]').click();await shot(page,'05-read-menu');await page.locator('[data-xmas-novel-menu-endings]').click();await shot(page,'06-read-open');
 await page.locator('[data-xmas-novel-ending="END-T1"]').click();await hide(page);await shot(page,'07-read-file-ribbon');await page.getByRole('button',{name:'やめる'}).click();await page.waitForTimeout(300);
 await page.locator('[data-xmas-novel-ending="END-X1"]').click();await hide(page);await shot(page,'08-read-jump');
 await page.getByRole('button',{name:'やめる'}).click();await page.locator('[data-xmas-novel-ending-back]').click();await page.waitForTimeout(800);
 const st=await page.evaluate(()=>{const r=document.querySelector('[data-xmas-novel]');return r&&r.getAttribute('data-xmas-novel');});console.log('閉じたあと',st);await shot(page,'09-read-back');
 if(errors.length){bad++;console.log('NG',errors[0]);} await page.context().close();}
// 3 横
{const {page,errors}=await open({width:844,height:390});await page.locator('[data-xmas-novel-endings]').click();await shot(page,'10-yoko');if(errors.length){bad++;console.log('NG',errors[0]);}await page.context().close();}
// 4 真エンドの前(視点の編・もしもの道は種類も章も伏せる)
{const {page,errors}=await open(vp,['END-X1','END-M1','END-A2']);await page.locator('[data-xmas-novel-endings]').click();await shot(page,'11-before-true');if(errors.length){bad++;console.log('NG',errors[0]);}await page.context().close();}
await browser.close();server.close();process.exit(bad?1:0);})();
