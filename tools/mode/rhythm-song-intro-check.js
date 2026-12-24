#!/usr/bin/env node
// 曲が始まる前の幕(ジャケット・曲名・難易度)を確かめる。
//
//   node tools/mode/rhythm-song-intro-check.js
//
// ① 幕の見た目(index.html の [data-rhythm-song-intro] の節)が残っている
//    2026-10-11: 新曲の公開のマージ(#2652)でこの節が丸ごと消え、本番の幕が暗幕も動きもないまま
//    演奏画面の上に文字だけ出ていた。画面は動くので誰も気づけない。ここで見張る。
// ② 並び: ジャケットが上、その下に曲名・難易度(2026-10-11 社長「ジャケットを上に、その下に曲名」)。
//    縦 390×844・360×640、横 844×390・640×360 で、画面からはみ出さず、重ならない
// ③ 長さ: 最短(RHYTHM_SONG_INTRO_MS)より早く閉じない。閉じてからカウントダウンが始まる
// ④ 準備の待ち(rhythmSongIntroHold): 渡した Promise が済むまで閉じない。タップで飛ばしても、済むまでは閉じない。
//    最長(RHYTHM_SONG_INTRO_MAX_MS)に達したら、済んでいなくても閉じる
// ⑤ 円盤石の輪(21-ring-load.jsx)の中: 全曲 × 3つの難易度で、字が助手の絵(見えている画素)・吹き出し・下の板に重ならず、曲名が「…」で切れない
//    2026-12-24: 縦は上げた手が「Lv.」「タップでとばす」に、横は長い曲名が助手に重なっていた(1曲だけ見て気づけなかったので、全曲で測る)。左上の「モンヒロビート」もジャケットに隠れない
const { passTitle } = require('../boot/pass-boot');
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT=path.resolve(__dirname,'..','..'),PORT=9047;
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};

// ① 見た目の節(ブラウザなしで見る)
const html=fs.readFileSync(path.join(ROOT,'monster-hero','index.html'),'utf8');
ok('index.html に幕の暗幕の指定がある',/\[data-rhythm-song-intro\]\{[^}]*background:/.test(html));
ok('index.html に閉じるときの消え方がある',/\[data-rhythm-song-intro\]\[data-intro-closing="1"\]/.test(html));
ok('index.html にジャケットの出る動きがある',/\[data-rhythm-song-intro-art\]\{[^}]*animation:/.test(html));

const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.m4a':'audio/mp4','.ico':'image/x-icon'};
// ⑤ 幕は数秒で閉じるので、輪の画面を写して置き、曲名・作者・難易度を入れ替えながら測る(ページの中で動かす)。戻り値は {件名:{n,max,例}}
const RING_MEASURE=async([sides,bottom,top])=>{
  let c=document.getElementById('ring-copy');
  if(!c){const ring=document.querySelector('[data-intro-ring]');if(!ring)return null;c=ring.cloneNode(true);c.id='ring-copy';c.style.zIndex='999';ring.parentElement.appendChild(c);
    const st=document.createElement('style');st.textContent='#ring-copy,#ring-copy *{animation:none!important;transition:none!important}';document.head.appendChild(st);
    const who=c.querySelector('.rl-who');await who.decode();const cv=document.createElement('canvas');cv.width=who.naturalWidth;cv.height=who.naturalHeight;const g=cv.getContext('2d');g.drawImage(who,0,0);
    const names=document.createElement('div');names.style.cssText='position:absolute;visibility:hidden';document.body.appendChild(names);const songs=rhythmDemoSongs(RHYTHM_SONGS);
    ReactDOM.createRoot(names).render(songs.map(song=>React.createElement('p',{key:song.songId},React.createElement(RhythmSongName,{song}))));
    for(let i=0;i<100&&names.childElementCount<songs.length;i++)await new Promise(r=>setTimeout(r,20));
    window.__ring={alpha:g.getImageData(0,0,cv.width,cv.height).data,w:cv.width,h:cv.height,songs:songs.map((song,i)=>({name:rhythmSongFullName(song),html:names.children[i].innerHTML,credit:rhythmSongIntroCredit(song)}))};}
  for(const [k,v] of [['left',sides],['right',sides],['bottom',bottom],['top',top]])c.style.setProperty('--mh-sa-'+k,v+'px');
  const M=window.__ring,q=s=>c.querySelector(s),R=e=>e.getBoundingClientRect(),who=q('.rl-who'),b=R(who),pos=getComputedStyle(who).objectPosition.split(' ').map(parseFloat),k=Math.min(b.width/M.w,b.height/M.h),
    ox=b.left+(b.width-M.w*k)*pos[0]/100,oy=b.top+(b.height-M.h*k)*pos[1]/100,solid=(x,y)=>{const u=Math.round((x-ox)/k),v=Math.round((y-oy)/k);return u>=0&&v>=0&&u<M.w&&v<M.h&&M.alpha[(v*M.w+u)*4+3]>60;};
  const T=q('[data-rhythm-song-intro-title]'),C=q('[data-rhythm-song-intro-credit]'),D=q('[data-rhythm-song-intro-difficulty]'),L=q('[data-rhythm-song-intro-level]'),box=q('[data-rhythm-song-intro-text]'),hint=box.querySelector('small:last-of-type:not(:first-child)')||[...box.querySelectorAll('small')].pop(),say=q('.rl-say'),out={};
  const lines=e=>{const g=document.createRange();g.selectNodeContents(e);return [...g.getClientRects()];},add=(what,n,ex)=>{const o=out[what]||(out[what]={n:0,max:0,ex:''});o.n++;if(n>o.max){o.max=Math.round(n);o.ex=ex;}};
  for(const song of M.songs){const fit=rhythmIntroTitleFit(song.name,c.dataset.introLayout==='landscape',true);T.innerHTML=song.html;T.style.fontSize=fit.size+'px';T.style.setProperty('--rl-em',fit.em.toFixed(1));fit.em>21?box.setAttribute('data-intro-title-long','1'):box.removeAttribute('data-intro-title-long');C.textContent=song.credit;C.style.display=song.credit?'-webkit-box':'none';
    for(const [d,lv] of [['EASY',7],['EXPERT',34],['SINGULARITY',65]]){D.textContent=d;L.textContent='Lv.'+lv;const ex=`${song.name} ${d}`,texts=[['曲名',T],['作者',C],['難易度',D],['Lv.',L],['タップでとばす',hint]].filter(([,e])=>e&&getComputedStyle(e).display!=='none'&&e.textContent);
      for(const [name,e] of texts){let hit=0,all=0;for(const r of lines(e))for(let x=r.left;x<r.right;x+=2)for(let y=r.top;y<r.bottom;y+=2){all++;if(solid(x,y))hit++;}if(hit>6)add(`${name}が助手に重なる(%)`,hit/all*100,ex);
        const s=R(say);if(name!=='難易度')for(const r of lines(e)){const w=Math.min(r.right,s.right)-Math.max(r.left,s.left),h=Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top);if(w>1&&h>1){add(`${name}が吹き出しに重なる(px)`,w,ex);break;}}}
      if(T.scrollWidth-T.clientWidth>1||T.scrollHeight-T.clientHeight>2)add('曲名が「…」で切れる',1,ex);
      const art=R(q('[data-rhythm-song-intro-art]')),mode=lines(q('.rl-mode'))[0],under=Math.min(mode.right,art.right)-Math.max(mode.left,art.left)>1?mode.bottom+2-art.top:0;if(under>.5)add('左上の「モンヒロビート」がジャケットに隠れる(px)',under,ex);
      const low=Math.max(...texts.map(([,e])=>R(e).bottom))-R(q('.rl-slab')).top,high=R(c).top-art.top;if(low>.5)add('字が下の板に入る(px)',low,ex);if(high>.5)add('ジャケットが上へはみ出す(px)',high,ex);}}
  return {songs:M.songs.length,out};
};
const serve=()=>new Promise(r=>{const s=http.createServer((req,res)=>{
  const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,''),f=path.join(ROOT,rel);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);});s.listen(PORT,()=>r(s));});

(async()=>{
  let playwright;
  try{playwright=require('playwright');}
  catch{console.log('SKIP: playwright が入っていないので確認できません');process.exit(failed?1:0);}
  const server=await serve();
  let browser;
  try{
    browser=await playwright.chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
    // 曲えらびまで進めて「決定」を押す。押した時刻を返す
    //   withCredit … 作者の行がある曲を選んでから押す(⑤で、作者の行も入れ替えて測るため)
    const openPlay=async(vp,withCredit=false)=>{
      const page=await browser.newPage({viewport:vp});
      await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        put('mh_breeder_name','テスト');put('mh_breeder_icon','🐣');put('mh_intro_done',true);put('mh_onboarded',true);
        put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);
        put('mh_assistant_selected_v1','mua');put('mh_assistant_unlock_seen_v1',true);put('mh_update_notice_seen_v1',true);
        put('mh_rhythm_tutorial_seen_v1',true);
        // 幕が出た時刻・閉じた時刻(幕が消えてカウントダウンが出た時刻)を、ページの中で毎フレーム記録する(2026-10-21)。
        //   前は「幕が出てから 900ms 待った」と決めつけて足していたので、読み込みが重いと実際に待った時間より短く見えて NG になった
        window.__mhIntro={clicked:null,shown:null,closed:null};
        const watch=()=>{const m=window.__mhIntro,now=performance.now(),intro=document.querySelector('[data-rhythm-song-intro]');
          if(intro&&m.shown==null)m.shown=now;
          if(m.shown!=null&&m.closed==null&&!intro&&document.querySelector('[data-rhythm-countdown-step]'))m.closed=now;
          requestAnimationFrame(watch);};
        requestAnimationFrame(watch);});
      const clickText=async(pat)=>page.evaluate((s)=>{const rx=new RegExp(s);
        const b=[...document.querySelectorAll('button')].find(x=>rx.test((x.innerText||'').replace(/\s+/g,' ').trim()));
        if(!b)return false;if(window.__mhIntro&&/^\^\(決定/.test(s))window.__mhIntro.clicked=performance.now();b.click();return true;},pat);
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'load',timeout:60000});
      await page.waitForFunction(()=>document.body?.innerText.includes('TAP TO START'),{timeout:40000});
      await page.getByRole('button',{name:'TAP TO START'}).click({force:true});
      await passTitle(page, {timeout:30000});
      await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),{timeout:40000});
      for(let i=0;i<6;i++){if(!(await clickText('^(受け取る|閉じる|OK|確認)$')))break;await page.waitForTimeout(250);}
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      await page.waitForSelector('[data-rhythm-mode-solo]',{timeout:30000}).catch(()=>{});
      await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
      await page.waitForTimeout(1500);
      if(withCredit){await page.evaluate(()=>{const row=rhythmDemoSongs(RHYTHM_SONGS).filter(x=>rhythmSongIntroCredit(x)).map(x=>document.querySelector(`[data-rhythm-song-row="${x.songId}"]`)).find(Boolean);if(row)row.click();});await page.waitForTimeout(700);}
      await clickText('^(決定|はじめる|プレイ|▶)$');
      await page.waitForSelector('[data-rhythm-song-intro]',{timeout:20000});
      return page;
    };
    // 幕が消えてカウントダウンが出るまでの時間(幕が出た時点から)
    const untilCountdown=async(page)=>page.evaluate(()=>new Promise(res=>{const t0=performance.now();
      const tick=()=>{if(document.querySelector('[data-rhythm-countdown-step]')&&!document.querySelector('[data-rhythm-song-intro]'))res(performance.now()-t0);
        else if(performance.now()-t0>15000)res(-1);else requestAnimationFrame(tick);};tick();}));
    const consts=async(page)=>page.evaluate(()=>({min:RHYTHM_SONG_INTRO_MS,max:RHYTHM_SONG_INTRO_MAX_MS,close:RHYTHM_SONG_INTRO_CLOSE_MS}));

    // ②③ 並びと長さ
    await eachPage([['縦390×844',{width:390,height:844}],['縦360×640',{width:360,height:640}],['横844×390',{width:844,height:390}],['横640×360',{width:640,height:360}]], async ([name,vp]) => {
      const page=await openPlay(vp);
      await page.waitForTimeout(900);
      const box=await page.evaluate(()=>{const q=s=>{const el=document.querySelector(s);if(!el)return null;const r=el.getBoundingClientRect();return {l:r.left,t:r.top,r:r.right,b:r.bottom};};
        const intro=document.querySelector('[data-rhythm-song-intro]');
        return {art:q('[data-rhythm-song-intro-art]'),title:q('[data-rhythm-song-intro-title]'),diff:q('[data-rhythm-song-intro-difficulty]'),
          bg:intro?getComputedStyle(intro).backgroundImage:'',vw:innerWidth,vh:innerHeight};});
      ok(`${name}: 暗幕が敷かれている`,/gradient/.test(box.bg),box.bg.slice(0,40));
      ok(`${name}: ジャケットと曲名と難易度が出る`,!!(box.art&&box.title&&box.diff));
      if(box.art&&box.title&&box.diff){
        ok(`${name}: ジャケットが曲名より上`,box.art.b<=box.title.t,`絵の下${box.art.b.toFixed(0)} / 曲名の上${box.title.t.toFixed(0)}`);
        const inside=[box.art,box.title,box.diff].every(r=>r.l>=0&&r.t>=0&&r.r<=box.vw+0.5&&r.b<=box.vh+0.5);
        ok(`${name}: 画面からはみ出さない`,inside);
      }
      if(name==='縦390×844'){
        const c=await consts(page);
        // ページの中で記録した時刻で測る。最短は「幕が見えてから」数える(2026-10-21 社長「幕が見えてから3秒」)ので、
        //   幕が出てから閉じるまでが最短以上(丸めの1フレームぶんは許す)。読み込みが重いと幕が出るのが遅れる(2026-10-21 に押してから 678ms)
        await page.waitForFunction(()=>window.__mhIntro&&window.__mhIntro.closed!=null,{timeout:15000}).catch(()=>{});
        const t=await page.evaluate(()=>window.__mhIntro);
        const fromClick=t.clicked!=null&&t.closed!=null?t.closed-t.clicked:-1,fromShown=t.shown!=null&&t.closed!=null?t.closed-t.shown:-1;
        ok('最短より早く閉じない(幕が見えてから数える)',fromShown>=c.min-17&&fromClick>=fromShown,`押してから ${fromClick.toFixed(0)}ms・幕が出てから ${fromShown.toFixed(0)}ms(最短${c.min}ms)`);
        const ms=fromShown;
        ok('閉じたあとカウントダウンが始まる',ms>0);
      }
      await page.close();
    });

    // ④ 準備の待ち
    {
      const page=await openPlay({width:844,height:390});
      const c=await consts(page);
      const accepted=await page.evaluate(()=>rhythmSongIntroHold(new Promise(r=>setTimeout(r,4200))));
      ok('幕のあいだは準備を受け付ける',accepted===true);
      const ms=await untilCountdown(page);
      ok('準備が済むまで閉じない(最短より長く待つ)',ms>=4200-150,`${ms.toFixed(0)}ms`);
      ok('準備が済んだら閉じる(最長まで待たない)',ms>0&&ms<c.max,`${ms.toFixed(0)}ms`);
      const late=await page.evaluate(()=>rhythmSongIntroHold(new Promise(()=>{})));
      ok('幕が閉じたあとは受け付けない',late===false);
      await page.close();
    }
    {
      const page=await openPlay({width:844,height:390});
      await page.evaluate(()=>rhythmSongIntroHold(new Promise(r=>setTimeout(r,3600))));
      await page.locator('[data-rhythm-song-intro]').dispatchEvent('pointerdown');
      await page.waitForTimeout(300);
      const waiting=await page.evaluate(()=>!!document.querySelector('[data-rhythm-song-intro-wait]'));
      ok('飛ばしても準備がまだなら幕を閉じず「まもなく はじまります」で待つ',waiting);
      const ms=await untilCountdown(page);
      ok('飛ばしたあと準備が済んだら閉じる',ms>=3600-300-150&&ms<5500,`${ms.toFixed(0)}ms`);
      await page.close();
    }
    {
      const page=await openPlay({width:844,height:390});
      const c=await consts(page);
      await page.evaluate(()=>rhythmSongIntroHold(new Promise(()=>{})));
      const ms=await untilCountdown(page);
      ok('準備が済まなくても最長で閉じる',ms>0&&ms<=c.max+c.close+400,`${ms.toFixed(0)}ms(最長${c.max}ms)`);
      await page.close();
    }
    {
      const page=await openPlay({width:844,height:390});
      await page.evaluate(()=>rhythmSongIntroHold(Promise.reject(new Error('準備の失敗'))));
      const ms=await untilCountdown(page);
      ok('準備が失敗しても閉じる',ms>0);
      await page.close();
    }
    // ⑤ 輪の画面: 幅・高さと、切り欠きの余白(左右・下・上)
    await eachPage([['縦',{width:390,height:844},[[390,844,0,34,47],[375,812,0,34,47],[390,664,0,0,0],[320,568,0,0,0],[320,454,0,0,0]]],['横',{width:844,height:390},[[844,390,47,21,0],[844,340,0,0,0],[667,375,0,0,0],[667,325,0,0,0],[568,320,0,0,0],[1024,768,0,0,0]]]], async ([name,vp,sizes])=>{
      const page=await openPlay(vp,true);
      if(!(await page.evaluate(()=>!!document.querySelector('[data-intro-ring] [data-rhythm-song-intro-credit]')))){ok(`${name}: 円盤石の輪が、作者の行つきで出る`,false);await page.close();return;}
      // 字の形(行の高さ・幅)は端末ごとに違う。別の字でも測って、ぎりぎりで触れない形を作らない(2026-12-24: 手元では通り、CI の字では1px触れていた)
      for(const font of ['','"DejaVu Sans",sans-serif']){
      if(font)await page.addStyleTag({content:`#ring-copy *{font-family:${font}!important}`});
      for(const [w,h,sides,bottom,top] of sizes){
        await page.setViewportSize({width:w,height:h});await page.waitForTimeout(150);
        const r=await page.evaluate(RING_MEASURE,[sides,bottom,top]);
        if(process.env.MH_SHOT_DIR)await page.screenshot({path:path.join(process.env.MH_SHOT_DIR,`ring-${w}x${h}${font?'-font2':''}.png`)});
        ok(`輪の画面 ${name}${w}×${h}${font?'(別の字)':''}: 全${r.songs}曲で、字が助手・吹き出し・下の板に重ならず、曲名が切れない`,Object.keys(r.out).length===0,Object.entries(r.out).map(([k,v])=>`${k} ${v.n}組・最大${v.max}(${v.ex})`).join(' / '));
      }}
      await page.close();
    });
  }catch(e){console.log('NG: 実行できませんでした —',e.message);failed++;}
  finally{if(browser)await browser.close();server.close();}
  console.log(failed?`\n${failed}件 NG`:'\nすべてOK');
  process.exit(failed?1:0);
})();
