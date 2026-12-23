#!/usr/bin/env node
// 演奏を始めるところで2つを確かめる。
//
//   node tools/mode/rhythm-start-sequence-check.js
//
// ① 判定ラインが外部CSS(Tailwind)なしでも見える
//    実機で「演奏を始めたときに下部の判定ラインがないときがある」と報告された
//    (2026-09-05)。位置(bottom-[12%])・厚み(h-[3px])・色(bg-gradient-to-r)を
//    すべてTailwindのクラスで書いていたのが原因。当時のTailwindはCDNのJITが
//    後からCSSを作るため、間に合わないあいだは「高さ0・背景なしの線」になった。
//    2026-09-12に静的CSS(monster-hero/tailwind.css)へ切り替えたので、
//    「あとから届く」状況そのものは無くなったが、**CSSが読めなかったいちばん悪い場合**の
//    備えとしてこの検査は残す。判定ラインは音ゲーでいちばん大事な目印なので、
//    外部のCSSに依存させない。そのため下で tailwind.css をわざと空にして測る。
//
// ② 曲がいきなり鳴らず、カウントダウンを挟む
//    「入ってすぐ音楽なるのも良くない？ 3秒から5秒ぐらいしてから演奏がいい」
//    (2026-09-05・ユーザー指摘)。READY→3→2→1 を出してから鳴らす。
const { passTitle } = require('../boot/pass-boot');
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT=path.resolve(__dirname,'..','..'),PORT=9013;
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ico':'image/x-icon'};
// ページの骨格だけを与えるCSS。
// わざと書かないもの:
//   ・[data-rhythm-judgment-line] の位置・厚み・色
//   ・[data-rhythm-play-area] の position
// この2つは「Tailwindが無くても効いていること」を確かめたい当のものなので、
// ここで足してしまうと検査にならない。実装側のインラインstyleだけで決まるはず
const SKELETON_CSS=`
html,body{height:100%;margin:0}
#root>div,#root>div>div{height:100%}
[data-rhythm-tap-test]{position:relative;display:flex;flex:1 1 0%;min-height:0;flex-direction:column;overflow:hidden;height:100%}
[data-rhythm-hud]{position:absolute;left:0;right:0;top:0;z-index:30;display:flex;pointer-events:none}
[data-rhythm-play-area]{flex:1 1 0%;min-height:0;margin:0 8px 8px}
[data-rhythm-note]{position:absolute;top:0;height:20px}
[data-rhythm-lane]{position:absolute;inset:0}
[data-rhythm-side-monster]{position:absolute}
`;
const serve=()=>new Promise(r=>{const s=http.createServer((req,res)=>{
  const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,''),f=path.join(ROOT,rel);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);});s.listen(PORT,()=>r(s));});

(async()=>{
  let playwright;
  try{playwright=require('playwright');}
  catch{console.log('SKIP: playwright が入っていないので確認できません');process.exit(0);}
  const server=await serve();
  let browser;
  try{
    browser=await playwright.chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    // 配信しているCSSをわざと落とす。ここを落とさないと「Tailwindが無くても」の検査にならない
    // (2026-09-12の静的化まではCDNを落としていた。落とす相手が変わっただけで意図は同じ)
    // 落とし方は「中身が空の CSS を返す」。通信の失敗(abort)にすると、本体を始めずに「読み込みに失敗しました」を出す
    // 作りになった(2026-12-23 #10597)ので、演奏まで進めない。その案内の側は tools/boot/load-error-retry-browser-check.js が見張る
    let emptyCss=0;
    await page.route('**/tailwind.css*',r=>{emptyCss++;return r.fulfill({status:200,contentType:'text/css',body:''});});
    await page.addInitScript(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
      put('mh_breeder_name','テスト');put('mh_breeder_icon','🐣');put('mh_intro_done',true);put('mh_onboarded',true);
      put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);
      put('mh_assistant_selected_v1','mua');put('mh_assistant_unlock_seen_v1',true);put('mh_update_notice_seen_v1',true);
      put('mh_rhythm_tutorial_seen_v1',true);});
    const clickText=async(pat,nth=0)=>page.evaluate(([s,i])=>{const rx=new RegExp(s);
      const l=[...document.querySelectorAll('button')].filter(b=>rx.test((b.innerText||'').replace(/\s+/g,' ').trim()));
      if(!l[i])return false;l[i].click();return true;},[pat,nth]);

    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'load',timeout:60000});
    await page.waitForFunction(()=>document.body?.innerText.includes('TAP TO START'),{timeout:40000});
    await page.getByRole('button',{name:'TAP TO START'}).click({force:true});
    await passTitle(page, {timeout:30000});
    await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),{timeout:40000});
    // 空振りの見張り: Tailwind の CSS が本当に効いていないこと(ファイル名や読み方が変わると、ふつうの画面を測ってしまう)
    const styled=await page.evaluate(()=>{const d=document.createElement('div');d.className='absolute hidden flex';document.body.appendChild(d);const v=getComputedStyle(d).position;d.remove();return v==='absolute';});
    ok('外部の CSS(Tailwind)が効いていない状態を作れている',emptyCss>0&&!styled,`空で返した回数 ${emptyCss}・Tailwind のクラス ${styled?'効いている':'効いていない'}`);
    for(let i=0;i<6;i++){if(!(await clickText('^(受け取る|閉じる|OK|閉じる|確認)$')))break;await page.waitForTimeout(250);}
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    // 入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    await page.waitForTimeout(1500);
    const started=await clickText('^(決定|はじめる|プレイ|▶)$');
    if(!started){
      const btns=await page.evaluate(()=>[...document.querySelectorAll('button')].map(b=>(b.innerText||'').replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,20));
      console.log('  [debug] 曲えらびのボタン:',btns.join(' / '));
    }

    // --- ② カウントダウン ---
    // 曲えらびを押した直後から見張る。カウントダウンが出ているあいだは曲が鳴っていないこと
    // 曲の読み込みと開幕演出を待つ時間を、4つの表示を調べる時間に含めない。
    await page.waitForSelector('[data-rhythm-countdown-step]', {state:'attached', timeout:30000});
    const seen=new Set();
    let sawCountdownBeforeNotes=null;
    for(let i=0;i<70;i++){
      const st=await page.evaluate(()=>{
        const c=document.querySelector('[data-rhythm-countdown-step]');
        const moving=[...document.querySelectorAll('[data-rhythm-note]')].some(n=>{
          const t=getComputedStyle(n).transform;return t&&t!=='none'&&!/matrix\(1, 0, 0, 1, 0, 0\)/.test(t);});
        return {step:c?(c.textContent||'').trim():null,moving};
      });
      if(st.step){seen.add(st.step);if(sawCountdownBeforeNotes===null)sawCountdownBeforeNotes=!st.moving;}
      if(!st.step&&seen.size>0)break;
      await page.waitForTimeout(120);
    }
    ok('演奏の前にカウントダウンが出る',seen.size>0,[...seen].join('→')||'出なかった');
    ok('READYと数字がそろって出る',seen.has('READY')&&seen.has('3')&&seen.has('2')&&seen.has('1'),
      [...seen].join('→'));
    ok('カウントダウン中はノーツが動いていない',sawCountdownBeforeNotes!==false,
      sawCountdownBeforeNotes===false?'数えているのにノーツが流れている':'流れていない');

    // --- ① 判定ライン ---
    // ページの骨格だけ与える。判定ラインとプレイエリアの position は与えないので、
    // ここから先で測る位置は実装側のインラインstyleだけで決まる
    await page.addStyleTag({content:SKELETON_CSS});
    await page.waitForTimeout(800);
    const line=await page.evaluate(()=>{
      const el=document.querySelector('[data-rhythm-judgment-line]');
      const area=document.querySelector('[data-rhythm-play-area]');
      if(!el||!area)return null;
      const r=el.getBoundingClientRect(),a=area.getBoundingClientRect(),cs=getComputedStyle(el);
      // 月蝕だけは透明な本体の ::before に線を描く。クラシックは本体の色を検査し続ける。
      const eclipse=!!el.closest('[data-rhythm-eclipse]');
      const ink=eclipse?getComputedStyle(el,'::before'):cs;
      const drawn=s=>s.display!=='none'&&s.visibility==='visible'&&Number(s.opacity)>0;
      const generated=!eclipse||(!['none','normal'].includes(ink.content)&&parseFloat(ink.width)>0&&parseFloat(ink.height)>=1);
      return {h:r.height,w:r.width,top:r.top,areaTop:a.top,areaH:a.height,
        bg:ink.backgroundImage!=='none'||ink.backgroundColor!=='rgba(0, 0, 0, 0)',
        visible:drawn(cs)&&drawn(ink)&&generated};
    });
    if(!line){
      const dbg=await page.evaluate(()=>({
        text:(document.body.innerText||'').replace(/\s+/g,' ').slice(0,300),
        btns:[...document.querySelectorAll('button')].map(b=>(b.innerText||'').replace(/\s+/g,' ').trim()).filter(Boolean).slice(0,20),
        area:!!document.querySelector('[data-rhythm-play-area]')}));
      console.log('  [debug] エリア有無:',dbg.area,'\n  [debug] 画面:',dbg.text,'\n  [debug] ボタン:',dbg.btns.join(' / '));
    }
    ok('判定ラインが見つかる',!!line);
    if(line){
      ok('Tailwindが無くても厚みがある',line.h>=1,`高さ${line.h.toFixed(1)}px`);
      ok('Tailwindが無くても幅がある',line.w>0,`幅${line.w.toFixed(0)}px`);
      ok('Tailwindが無くても色が付いている',line.bg,line.bg?'':'背景が透明');
      ok('Tailwindが無くても隠れていない',line.visible);
      // 下から12%の位置。プレイエリアの下半分にあれば「置き場所が決まっている」
      const rel=line.areaH>0?(line.top-line.areaTop)/line.areaH:0;
      ok('プレイエリアの下のほうに置かれている',rel>0.5,`エリアの上から${(rel*100).toFixed(0)}%`);
    }
    // --- ③ 数えている途中でやり直しても、また数え直して遊べる ---
    // カウントダウン中にリスタートすると、待っている処理が解決されないまま残り、
    // そのプレイが始まらなくなることがあった(2026-09-05)
    await page.evaluate(()=>{const b=document.querySelector('[data-rhythm-pause]');b&&b.click();});
    await page.waitForTimeout(400);
    const restarted=await page.evaluate(()=>{
      const b=[...document.querySelectorAll('button')].find(x=>x.hasAttribute('data-rhythm-pause-restart'));
      if(!b)return false;b.click();return true;});
    ok('ポーズからリスタートできる',restarted);
    if(restarted){
      let sawAgain=false,played=false;
      for(let i=0;i<80;i++){
        // ノーツは公開フラグ rhythmCanvasNotes が true になってから(2026-09-07)
        // [data-rhythm-note-canvas] 1枚へ描いている。要素を数える書き方のままだと
        // 常に0個で、「カウントダウンのあと止まったまま」と誤って言い続けることになる。
        // canvas 版は「透明でない画素が描かれているか」で、演奏が始まったことを見る
        const st=await page.evaluate(()=>{
          const canvas=document.querySelector('[data-rhythm-note-canvas]');
          let painted=0;
          if(canvas&&canvas.width>0&&canvas.height>0){
            try{const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
              for(let i=3;i<d.length;i+=4){if(d[i]>8){painted=1;break;}}
            }catch{painted=0;}
          }
          return {step:(document.querySelector('[data-rhythm-countdown-step]')||{}).textContent||null,
            notes:canvas?painted:document.querySelectorAll('[data-rhythm-note]').length};
        });
        if(st.step)sawAgain=true;
        if(sawAgain&&!st.step&&st.notes>0){played=true;break;}
        await page.waitForTimeout(120);
      }
      ok('やり直すとカウントダウンも数え直す',sawAgain);
      ok('数え直したあとちゃんと演奏が始まる',played,played?'':'カウントダウンのあと止まったまま');
    }
  }catch(error){
    ok('確認を最後まで進められる',false,String(error).split('\n')[0]);
  }finally{
    await browser?.close();
    server.close();
  }
  console.log(failed===0?'\nすべてOK':`\n${failed}件のNGがあります`);
  process.exit(failed===0?0:1);
})();
