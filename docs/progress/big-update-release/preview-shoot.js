'use strict';
// 下書き(release-entries.js)を、お知らせの新しい画面へ手元だけで流し込んで撮る。a = モンサクの新しい技を出さない形 / b = 出す形
// 使い方: 新しい画面の入った枝をビルドし、絵を monster-hero/images/events/big-update-*.webp に置いてから、その枝のルートで OUT=<出力> node <このファイル> a,b
const fs=require('fs'),path=require('path'),http=require('http');const ROOT=path.resolve(process.env.ROOT||process.cwd()),S=process.env.OUT||path.join(ROOT,'tools/out/news-preview');
const playwright=require('playwright');const {openSession}=require(ROOT+'/tools/playbot/lib/session');const {prepareVeteran}=require(ROOT+'/tools/playbot/lib/seeds');const {SCENES}=require(ROOT+'/tools/browser/visual-scenes');
process.env.SHOT_DSF='2';
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const FX='images/events/big-update-battle-fx.webp';
const forms={
 a:({READY})=>{const r=READY.map(e=>({...e}));const f=r.find(e=>e.title==='技の演出を強化');f.image=FX;return r;},
 b:(d)=>{const r=forms.a(d);const w=d.WAITING.map(e=>({...e}));r.splice(1,0,w[0]);return r;},
};
async function run(tag,port){
 const data=forms[tag](require('./release-entries.js'));const out=path.join(S,'prev');fs.mkdirSync(path.join(out,'_bot',tag),{recursive:true});
 const report={headed:false,shotNo:0,issues:[],issueKeys:new Set(),steps:[],screens:new Map()};
 const s=await openSession({playwright,pageUrl:`http://localhost:${port}/monster-hero/index.html`,port,out:path.join(out,'_bot',tag),rand:()=>0.4,persona:`pv-${tag}`,report,viewport:{width:390,height:844}});const p=s.page;
 await p.route(/\/data\/changelog\.js/,r=>r.fulfill({status:200,contentType:'text/javascript',body:fs.readFileSync(path.join(ROOT,'monster-hero/data/changelog.js'),'utf8')+`\n;CHANGELOG.unshift(...${JSON.stringify(data)});`}));
 await p.addInitScript(()=>{try{localStorage.setItem('mh_changelog_timed_seen_fix_v1','true');localStorage.setItem('mh_home_refresh_preview_proto','1');
  if(!localStorage.getItem('__s')){for(const t of ['update','issue']){localStorage.removeItem('mh_changelog_seen_ids_'+t);localStorage.setItem('mh_changelog_seen_'+t,JSON.stringify('2026-12-24 12:00'));}localStorage.setItem('__s','1');}}catch(_){}});
 const shot=n=>p.waitForTimeout(500).then(()=>p.screenshot({path:path.join(out,`${tag}-${n}.png`)}));
 try{await prepareVeteran(s);await s.backHome();await s.dismissOverlays(10);const open=SCENES.find(x=>x.id==='home-changelog').go;const shown=()=>p.locator('[data-changelog-list]').count();
 for(let i=0;i<4&&!(await shown());i++){await p.waitForTimeout(500);await s.dismissOverlays(10);await open(s).catch(()=>{});}
 await p.waitForTimeout(700);await shot('top');
 console.log(tag,JSON.stringify(await p.evaluate(()=>({fresh:document.querySelector('[data-news-fresh]')?.dataset.newsFresh,top:[...document.querySelectorAll('[data-news-top] [data-news-id]')].map(e=>e.innerText.split('\n').join('|').slice(0,70)),folds:[...document.querySelectorAll('[data-news-fresh] [data-news-fold]')].map(e=>e.innerText.replace(/\n/g,' '))}))));
 const n=await p.locator('[data-news-top] [data-changelog-toggle]').count();
 for(let i=0;i<n;i++){const b=p.locator('[data-news-top] [data-changelog-toggle]').nth(i);await b.click();await p.waitForTimeout(500);await p.locator('[data-news-top] [data-news-id]').nth(i).evaluate(e=>{const l=document.querySelector('[data-changelog-list]');l.scrollTop+=e.getBoundingClientRect().top-l.getBoundingClientRect().top-8;});await shot('open'+(i+1));await p.locator('[data-changelog-fold-bottom]').first().click();await p.waitForTimeout(200);}
 }catch(e){console.log(tag,'NG',String(e).slice(0,300));await shot('stop').catch(()=>{});}finally{await(s.close?s.close():p.context().browser().close());}
}
(async()=>{const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});await new Promise(o=>sv.listen(0,o));
 await Promise.all((process.argv[2]||'a,b').split(',').map(t=>run(t,sv.address().port)));sv.close();process.exit(0);})();
