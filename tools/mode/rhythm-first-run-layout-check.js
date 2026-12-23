#!/usr/bin/env node
// 「初回起動でノーツが出ないまま MISS だけが積み上がる」の再発を防ぐ。
//
//   node tools/mode/rhythm-first-run-layout-check.js
//
// 【何が起きていたか】(2026-09-05・実機の指摘「初回起動時はよくこの状態になる」)
// 演奏画面のノーツは、プレイエリアの大きさを測って置き場所を決めている。
// その測定を「高さが0でなければ正しい」とみなして覚え込んでいたため、
// まだ組み上がっていない最中の値(絵の読み込み前・スタイルが効く前・画面の回転中)を
// そのまま固定してしまい、ノーツが画面の外に置かれたまま戻らなくなっていた。
// 曲だけは進むので MISS が次々に確定し、ライフだけが減っていく。
// リスタートで直っていたのは、そのとき覚えた値を捨てていたからにすぎない。
//
// 【この検査のやり方】
// 配信しているCSS(monster-hero/tailwind.css)をわざと空にし、
// スタイルが効かない状態のまま演奏を始めさせて、途中でスタイルを流し込む。
// 実機で言えば「画面が組み上がるのが遅れている」状態そのもの
// (2026-09-12に静的CSSへ切り替えたので、落とす相手がCDNからこのファイルへ変わった)。
//   ① 組み上がる前のあいだ、ライフが減らないこと(見えないノーツで減点しない)
//   ② 組み上がったあとは、ノーツがちゃんと画面に出て遊べること
const { passTitle } = require('../boot/pass-boot');
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT=path.resolve(__dirname,'..','..'),PORT=8996;
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ico':'image/x-icon'};
const serve=()=>new Promise(r=>{const s=http.createServer((req,res)=>{
  const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,''),f=path.join(ROOT,rel);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);});s.listen(PORT,()=>r(s));});

// 演奏画面が「組み上がった」状態にするための最低限のスタイル。
// このサンドボックスは外部CDNのCSSを取りに行けないので、遅れて効くぶんをここで足す
const LAYOUT_CSS=`
html,body{height:100%;margin:0}
#root>div,#root>div>div{height:100%}
[data-rhythm-tap-test]{position:relative;display:flex;flex:1 1 0%;min-height:0;flex-direction:column;overflow:hidden;height:100%}
[data-rhythm-hud]{position:absolute;left:0;right:0;top:0;z-index:30;display:flex;pointer-events:none}
[data-rhythm-play-area]{position:relative;flex:1 1 0%;min-height:0;overflow:hidden;margin:0 8px 8px}
[data-rhythm-note]{position:absolute;top:0;height:20px}
[data-rhythm-judgment-line]{position:absolute;bottom:12%;left:0;right:0;height:3px}
[data-rhythm-lane]{position:absolute;inset:0}
[data-rhythm-side-monster]{position:absolute}
`;

(async()=>{
  let playwright;
  try{playwright=require('playwright');}
  catch{console.log('SKIP: playwright が入っていないので確認できません');process.exit(0);}
  const server=await serve();
  let browser;
  try{
    browser=await playwright.chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required']});
    const page=await browser.newPage({viewport:{width:390,height:844}});
    // 配信しているCSSをわざと落として「まだ組み上がっていない」状態を作る。
    // ここを落とさないと、静的CSS(2026-09-12に切り替え)は最初の描画までに間に合うので
    // 崩れた場面そのものが作れず、この検査は何も確かめていないことになる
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
    for(let i=0;i<6;i++){if(!(await clickText('受け取る|閉じる|OK|閉じる')))break;await page.waitForTimeout(250);}
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    // 入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    // 曲えらびの「決定」は data-rhythm-demo-start が目印。
    // 文字で探していたころは、みゅあの吹き出し（「…決定！ それだけで始まるよ♪」）まで
    // 拾ってしまい、そのセリフが出た回だけ吹き出しが開いて演奏へ入れなかった。
    // セリフは毎回変わるので、日によって落ちる検査になっていた(2026-09-06)。
    // モンヒロビートは入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    await page.waitForSelector('[data-rhythm-demo-start]',{timeout:30000});
    await page.evaluate(()=>document.querySelector('[data-rhythm-demo-start]').click());
    // 「1秒待つ」で測っていたが、機械が混んでいるとまだ演奏画面へ入っていないことがあり、
    // この検査だけが日によって落ちていた(2026-09-06)。ノーツが並ぶまで待つ。
    // 組み上がっていない状態はCSSを止めているあいだずっと続くので、
    // 待っても「崩れたまま演奏が始まっている」という見たい場面は壊れない。
    await page.waitForSelector('[data-rhythm-play-area]',{timeout:30000}).catch(()=>{});
    // ノーツの描き方は2つある。要素版は [data-rhythm-note] が1個ずつ並ぶが、
    // canvas 版(2026-09-07・公開フラグ rhythmCanvasNotes=true。いまの公開はこちら)は
    // [data-rhythm-note-canvas] 1枚へ毎フレーム描くので、要素は1つも出てこない。
    // 要素を待つ書き方のままだと30秒まるまる待ってから測ることになり、
    // そのあいだに崩れたまま曲が進んでしまう。どちらの描き方でも「置かれた」ところまでを待つ
    await page.waitForSelector('[data-rhythm-note-canvas],[data-rhythm-note]',{timeout:30000}).catch(()=>{});

    // canvas 版は「透明でない画素が描かれているか」で、画面にノーツが出ているかを見る。
    // canvas は毎フレーム全面を消してから描き、判定ラインは要素なので、描かれていれば必ずノーツ
    const snap=()=>page.evaluate(()=>{
      const area=document.querySelector('[data-rhythm-play-area]');
      const canvas=document.querySelector('[data-rhythm-note-canvas]');
      const notes=[...document.querySelectorAll('[data-rhythm-note]')];
      const onScreen=notes.filter(n=>{const s=getComputedStyle(n);
        if(s.display==='none'||s.opacity==='0')return false;
        const r=n.getBoundingClientRect();return r.height>0&&r.bottom>0&&r.top<window.innerHeight;});
      let painted=0;
      if(canvas&&canvas.width>0&&canvas.height>0){
        try{const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          for(let i=3;i<d.length;i+=4){if(d[i]>8){painted++;if(painted>32)break;}}
        }catch{painted=0;}
      }
      return {area:area?Math.round(area.getBoundingClientRect().height):null,canvas:!!canvas,
        notes:notes.length,onScreen:canvas?painted:onScreen.length,
        life:Number((document.querySelector('[data-rhythm-life-value]')||{}).textContent||0)};
    });

    const entered=await snap();
    ok('演奏画面へ入れている',entered.area!==null&&(entered.canvas||entered.notes>0),
      `エリア高さ${entered.area}px / 描き方=${entered.canvas?'canvas':`要素${entered.notes}個`}`);
    // 組み上がる前の崩れ方は描き方で変わる。要素版は譜面のぶんだけ要素が縦に積み上がって
    // 画面より大きくなり(実測3352px)、canvas 版は中身が絶対配置だけになって潰れる(実測18px)。
    // どちらも「組み上がったあとの844px付近」から大きく外れた状態。これを作れていないと検査にならない
    ok('組み上がる前は画面が実際に崩れている',entered.area!==null&&(entered.area<600||entered.area>844),
      `エリア高さ${entered.area}px（画面は844px。組み上がると844px付近になる）`);

    // 組み上がらないまま4秒すごす
    await page.waitForTimeout(4000);
    const before=await snap();
    ok('見えていないあいだはライフが減らない',before.life>=1000,
      `ライフ${before.life}（見えないノーツをMISSにして削っていないか）`);

    // ここで組み上がる
    await page.addStyleTag({content:LAYOUT_CSS});
    // 「1.5秒待つ」だと、機械が混んでいる回だけノーツがまだ流れてこず落ちていた。
    // 出るまで待って、それでも出なければNGにする（見たいことは変えていない）。
    await page.waitForFunction(()=>{
      const canvas=document.querySelector('[data-rhythm-note-canvas]');
      if(canvas){
        if(!(canvas.width>0&&canvas.height>0))return false;
        try{const d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
          for(let i=3;i<d.length;i+=4)if(d[i]>8)return true;
        }catch{return false;}
        return false;
      }
      return [...document.querySelectorAll('[data-rhythm-note]')].some(note=>{
        const style=getComputedStyle(note);
        if(style.display==='none'||style.opacity==='0')return false;
        const rect=note.getBoundingClientRect();
        return rect.height>0&&rect.bottom>0&&rect.top<window.innerHeight;
      });
    },undefined,{timeout:20000,polling:200}).catch(()=>{});
    const after=await snap();
    ok('組み上がったら大きさを測り直している',after.area!==null&&after.area<=844,
      `エリア高さ${after.area}px（覚えたままの古い値で固まっていないか）`);
    ok('組み上がったらノーツが画面に出る',after.onScreen>0,`画面のノーツ${after.onScreen}個`);
  }catch(error){
    ok('確認を最後まで進められる',false,String(error).split('\n')[0]);
  }finally{
    await browser?.close();
    server.close();
  }
  console.log(failed===0?'\nすべてOK':`\n${failed}件のNGがあります`);
  process.exit(failed===0?0:1);
})();
