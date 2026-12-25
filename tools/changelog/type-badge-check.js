#!/usr/bin/env node
// 更新情報の一覧で、不具合修正と新機能が見分けられることを確かめる。
//
//   node tools/changelog/type-badge-check.js
//
// 【なぜ要るか】(2026-09-05・ユーザー指摘)
// 「直近の更新情報が不具合修正との区別がついてないから判別つく仕組みにして」
//
// データには前から type(fix/feature/update/market/issue)があったのに、画面へは
// 日付とタイトルと本文しか出しておらず、読んでも種類が分からなかった。
// ここでは実際にタイトル画面の更新履歴を開き、各項目に種類の札が付いていることを見る。
const { reachNews } = require('../boot/pass-boot');
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT=path.resolve(__dirname,'..','..'),PORT=8997;
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ico':'image/x-icon'};
const serve=()=>new Promise(r=>{const s=http.createServer((req,res)=>{
  const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,''),f=path.join(ROOT,rel);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);});s.listen(PORT,()=>r(s));});

// --- データ側 ---
const vm=require('vm');
const src=fs.readFileSync(path.join(ROOT,'monster-hero','data','changelog.js'),'utf8');
const box={};vm.createContext(box);vm.runInContext(src+';globalThis.__c=CHANGELOG;',box);
const shipped=box.__c.filter(e=>e.dev!==true);
// event は 2026-09-17 に足した(期間限定イベントの開催・閉幕。それまで update=「改善」と出ていた)。
// 画面側の CHANGELOG_TYPE_LABELS にラベルと色がある種別だけをここへ並べる
const KNOWN=['fix','feature','update','market','issue','mode','content','event'];
ok('出している項目に必ず種類が付いている',
  shipped.every(e=>KNOWN.includes(e.type)),
  shipped.filter(e=>!KNOWN.includes(e.type)).slice(0,3).map(e=>`${e.date} ${e.title}`).join(' / ')||`${shipped.length}件すべて`);
const counts={};shipped.forEach(e=>counts[e.type]=(counts[e.type]||0)+1);
ok('不具合修正と新機能がどちらも記録されている',(counts.fix||0)>0&&(counts.feature||0)>0,JSON.stringify(counts));

// --- 画面側 ---
(async()=>{
  let playwright;
  try{playwright=require('playwright');}
  catch{console.log('SKIP: playwright が入っていないので画面は確認できません');process.exit(failed?1:0);}
  const server=await serve();
  let browser;
  try{
    browser=await playwright.chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'load',timeout:60000});
    await reachNews(page, { timeout: 40000 }); // 「更新履歴(お知らせ)」のボタンがある始まりの画面まで
    await page.waitForTimeout(1200);
    const opened=await page.evaluate(()=>{
      const b=[...document.querySelectorAll('button')].find(x=>/お知らせ|更新情報|更新履歴|✦/.test(x.innerText||''));
      if(!b)return false;b.click();return true;});
    ok('更新履歴を開ける',opened,
      opened?'':await page.evaluate(()=>[...document.querySelectorAll('button')].map(x=>(x.innerText||'').trim()).filter(Boolean).slice(0,12).join(' / ')));
    if(opened){
      await page.waitForTimeout(800);
      // NEW がある人は「NEW」のタブから開くので、「更新情報」へ移ってから見る(2026-12-26 r1223-864)
      await page.evaluate(()=>{const b=[...document.querySelectorAll('.mh-changelog-tabs button')].find(x=>x.innerText.includes('更新情報'));b&&b.click();});
      await page.waitForTimeout(400);
      // 新しいお知らせの画面(公開の印 homeRefresh)は article と種類の札を使わず、遊びごとの行に畳んで並べる。
      // 同じ物を見るために、畳んだ行を全部開き、出ている項目を元のデータと突き合わせて種類を読む(題も本物と同じか見る)。
      // 札の代わりに、どの遊びの話か(行の見出しか、大きい札の上の字)が全部の項目に付いていることを見る
      const board=await page.evaluate(()=>!!document.querySelector('[data-changelog-list] [data-news-board]'));
      const readBoard=async()=>{
        await page.evaluate(()=>document.querySelectorAll('[data-changelog-list] [data-news-fold][aria-expanded="false"]').forEach(b=>b.click()));
        await page.waitForTimeout(500);
        return page.evaluate(()=>{
          const all=new Map([...changelogEntriesOfTab('update'),...changelogEntriesOfTab('issue')].map(e=>[e.id,e]));
          return [...document.querySelectorAll('[data-changelog-list] [data-news-id]')].map(el=>{
            const entry=all.get(el.dataset.newsId),panel=el.closest('.mhn-panel');
            const label=(el.querySelector('.mhn-meta')||(panel&&panel.querySelector('header b,[data-news-fold] b'))||{}).textContent||'';
            const real=!!entry&&el.getBoundingClientRect().height>0&&(el.innerText||'').replace(/\s/g,'').includes(entry.title.replace(/\s/g,''));
            return {kind:real&&label.trim()?entry.type:'(札なし)',tone:real?entry.type:''};});});
      };
      const boardView=board?await readBoard():null;
      const view=boardView?{articles:boardView.length,withKind:boardView.filter(a=>a.kind!=='(札なし)').length,all:boardView}:await page.evaluate(()=>{
        const list=document.querySelector('[data-changelog-list]');
        const articles=[...(list?list.querySelectorAll('article'):[])];
        return {
          articles:articles.length,
          withKind:articles.filter(a=>a.querySelector('.mh-changelog-kind')).length,
          all:articles.map(a=>({
            kind:(a.querySelector('.mh-changelog-kind')||{}).textContent||'(札なし)',
            tone:(a.querySelector('.mh-changelog-kind')||{}).dataset?.kind||''})),
          first:articles.slice(0,5).map(a=>({
            kind:(a.querySelector('.mh-changelog-kind')||{}).textContent||'(札なし)',
            tone:(a.querySelector('.mh-changelog-kind')||{}).dataset?.kind||'',
            title:(a.querySelector('b')||{}).textContent||''})),
        };
      });
      ok('更新履歴に項目が並んでいる',view.articles>0,`${view.articles}件`);
      ok(board?'すべての項目に題と、どの遊びの話かが出ている':'すべての項目に種類の札が付いている',view.articles>0&&view.withKind===view.articles,
        `${view.withKind}/${view.articles}件`);
      // 2026-09-05: 以前は「直近5件に2種類以上あること」を見ていたが、
      // 不具合修正を別タブへ移したあとは、たまたま同じ種類が続くと落ちる。
      // 「その日の並び順」ではなく、一覧全体に複数の種類が出ていることを見る
      const allKinds=new Set(view.all.map(f=>f.kind));
      ok('一覧に複数の種類が出ている',allKinds.size>=2,[...allKinds].join(' / '));
      // 2026-09-05: 不具合修正(fix)は「不具合情報」タブへ移した。
      // 上にタブがあるのに不具合修正が「更新情報」に並んでいて、分かれている意味が
      // なかったため(ユーザー指摘)。ここでは「左に混ざっていないこと」と
      // 「右に出ていること」を両方見る。片方だけだと、全部を片側へ寄せても通ってしまう
      const tones=async()=>board?(await readBoard()).map(a=>a.tone):page.evaluate(()=>[...document.querySelectorAll('[data-changelog-list] article')]
        .map(a=>(a.querySelector('.mh-changelog-kind')||{}).dataset?.kind||''));
      const updateTones=await tones();
      ok('更新情報タブに不具合修正・調査中が混ざっていない',
        updateTones.length>0&&!updateTones.some(t=>t==='fix'||t==='issue'),
        `${updateTones.length}件: ${[...new Set(updateTones)].join(',')}`);
      const switched=await page.evaluate(()=>{
        const b=[...document.querySelectorAll('.mh-changelog-tabs button')].find(x=>/不具合情報/.test(x.innerText||''));
        if(!b)return false;b.click();return true;});
      ok('不具合情報タブへ切り替えられる',switched);
      if(switched){
        await page.waitForTimeout(500);
        const issueTones=await tones();
        ok('不具合情報タブに不具合修正が出ている',issueTones.some(t=>t==='fix'),
          `${issueTones.length}件: ${[...new Set(issueTones)].join(',')}`);
        ok('不具合情報タブに新機能・改善・マーケットが混ざっていない',
          issueTones.length>0&&issueTones.every(t=>t==='fix'||t==='issue'),
          `${[...new Set(issueTones)].join(',')}`);
      }
    }
  }catch(error){
    ok('確認を最後まで進められる',false,String(error).split('\n')[0]);
  }finally{
    await browser?.close();server.close();
  }
  console.log(failed===0?'\nすべてOK':`\n${failed}件のNGがあります`);
  process.exit(failed===0?0:1);
})();
