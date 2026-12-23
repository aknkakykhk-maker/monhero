// モンヒロビートで WebGL の準備が途中で失敗したとき、「ふつう」の描き方(Canvas 2D)へ戻って
// ノーツが見えるかを、実際の演奏画面で確かめる(2026-09-26)。
//
//   node tools/mode/rhythm-webgl-fallback-check.js
//
// 【なぜ要るか】
// canvas から WebGL を取れたのに、そのあとの準備(シェーダを作る・つなぐ)で失敗すると、
// 同じ canvas からは 2D も取り出せず、描き込み先が無いまま曲が進んでいた。判定とスコアは進むのに
// ノーツが1つも見えない。いまは演奏画面が RHYTHM_CANVAS_RENDERER.ready を見て canvas を作り直し、
// 2D へ戻す。ここでは WebGL の準備をわざと失敗させて(createProgram が null を返す)確かめる。
//   ① 描き方「軽い」(WebGL)を選んでいても、ノーツの canvas は 2D で描いている
//   ② 実際にノーツが描かれている(画素がある)
//   ③ 例外が出ていない
// あわせて、失敗させないときは WebGL で描けていること(この検査の前提)も見る。
// 直す前のコードに当てると、②で落ちる(描き込み先が無く、画素が0のまま)ことを確かめてある。
const { passTitle } = require('../boot/pass-boot');
const http=require('http'),path=require('path'),fs=require('fs');
const ROOT=path.resolve(__dirname,'..','..'),PORT=9181;
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ico':'image/x-icon'};
const serve=()=>new Promise(r=>{const s=http.createServer((req,res)=>{
  const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,''),f=path.join(ROOT,rel);
  if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':MIME[path.extname(f).toLowerCase()]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);});s.listen(PORT,()=>r(s));});

const play=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/30-rhythm-play.jsx'),'utf8');
const rhythm=fs.readFileSync(path.join(ROOT,'monster-hero/data/rhythm-mode.js'),'utf8');
ok('描き込み先が取れているかを演奏画面から見られる(ready)',/get ready\(\)\{return !!ctx;\}/.test(rhythm));
ok('背景の WebGL も同じ手放し方をする',/release\(\)\{[^\n]*rhythmReleaseGL\(gl\);\}/.test(play)&&!/loseContext\(\)/.test(play));
ok('取れなかったときは canvas を作り直して 2D へ戻す',
  play.includes('if(webglNotes&&canvas&&RHYTHM_CANVAS_RENDERER.ready===false){setWebglLost(true);'));

(async()=>{
  let playwright;
  try{playwright=require('playwright');}
  catch{console.log('SKIP: playwright が入っていないので確認できません');process.exit(0);}
  const server=await serve();
  let browser;
  try{
    browser=await playwright.chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--ignore-gpu-blocklist']});
    for(const kind of ['normal','broken','lost']){
      const breakGl=kind==='broken',label=breakGl?'WebGL の準備を失敗させたとき':kind==='lost'?'演奏中に端末が WebGL を取り上げたとき':'ふだん';
      const page=await browser.newPage({viewport:{width:390,height:844}});
      const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      await page.addInitScript(([broken])=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
        put('mh_breeder_name','テスト');put('mh_breeder_icon','🐣');put('mh_intro_done',true);put('mh_onboarded',true);
        put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);
        put('mh_assistant_selected_v1','mua');put('mh_assistant_unlock_seen_v1',true);put('mh_update_notice_seen_v1',true);
        put('mh_rhythm_tutorial_seen_v1',true);
        // 描き方「軽い」= WebGL で描く
        put('mh_rhythm_settings_v1',{noteDrawMode:'LIGHT'});
        if(broken&&typeof WebGLRenderingContext!=='undefined'){WebGLRenderingContext.prototype.createProgram=function(){return null;};}
      },[breakGl]);
      const clickText=async(pat,nth=0)=>page.evaluate(([s,i])=>{const rx=new RegExp(s);
        const l=[...document.querySelectorAll('button')].filter(b=>rx.test((b.innerText||'').replace(/\s+/g,' ').trim()));
        if(!l[i])return false;l[i].click();return true;},[pat,nth]);
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`,{waitUntil:'load',timeout:60000});
      await page.waitForFunction(()=>document.body?.innerText.includes('TAP TO START'),{timeout:40000});
      await page.getByRole('button',{name:'TAP TO START'}).click({force:true});
      await passTitle(page, {timeout:30000});
      await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),{timeout:40000});
      for(let i=0;i<6;i++){if(!(await clickText('^(受け取る|閉じる|OK|閉じる|確認)$')))break;await page.waitForTimeout(250);}
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());await page.waitForTimeout(1200);
      // 入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
      await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
      // タイミング合わせは、決まった譜面がすぐ流れはじめる(曲えらびを通らなくてよい)
      await page.evaluate(()=>document.querySelector('[data-rhythm-demo-options]')?.click());await page.waitForTimeout(600);
      // 新しいオプション(42-refresh-f-options.jsx)では、「タイミング」の石を選び、値を押して開く板の中に「実際の画面で合わせる」がある
      if(await page.evaluate(()=>!!document.querySelector('[data-rbto]'))){await page.evaluate(()=>document.querySelector('[data-rbto-stone="timing"]')?.click());await page.waitForTimeout(200);await page.evaluate(()=>document.querySelector('.rbto-value')?.click());await page.waitForTimeout(400);}
      const opened=await page.evaluate(()=>{const b=document.querySelector('[data-rhythm-calibrator-open]');if(!b)return false;b.click();return true;});
      ok(`[${label}] 演奏画面を開ける`,opened);
      if(!opened){await page.close();continue;}
      // カウントダウンのあと、ノーツが流れてくるまで待つ
      let drawn=0,backend='';
      for(let i=0;i<40;i++){
        await page.waitForTimeout(250);
        const st=await page.evaluate(()=>{
          const c=document.querySelector('canvas[data-rhythm-note-backend]');
          if(!c)return {backend:'',drawn:0};
          const backend=c.getAttribute('data-rhythm-note-backend');
          // WebGL は画素を読み出せない(preserveDrawingBuffer なし)ので、2D のときだけ数える
          if(backend!=='2d')return {backend,drawn:-1};
          const ctx=c.getContext('2d');
          if(!ctx)return {backend,drawn:0};
          const d=ctx.getImageData(0,0,c.width,c.height).data;
          let drawn=0;for(let k=3;k<d.length;k+=16)if(d[k]>0)drawn++;
          return {backend,drawn};
        });
        backend=st.backend;
        if(st.drawn!==0){drawn=st.drawn;if(st.drawn>0)break;}
      }
      if(breakGl){
        ok(`[${label}] ノーツの canvas は 2D で描いている`,backend==='2d',backend||'(canvas なし)');
        ok(`[${label}] ノーツが実際に描かれている`,drawn>0,`${drawn}画素`);
      }else{
        ok(`[${label}] (前提) WebGL で描いている`,backend==='webgl',backend||'(canvas なし)');
      }
      const noteCanvas=()=>page.evaluate(()=>{const c=document.querySelector('canvas[data-rhythm-note-backend]');return c?{w:c.width,h:c.height,backend:c.getAttribute('data-rhythm-note-backend')}:null;});
      if(kind==='lost'){
        // 裏へ回したときなどに iPhone が WebGL を取り上げる。canvas を作り直して 2D で描き続ける(1×1 の canvas を使い回さない)
        await page.evaluate(()=>document.querySelector('canvas[data-rhythm-note-backend]').getContext('webgl').getExtension('WEBGL_lose_context').loseContext());
        let c=null,px=0;
        for(let i=0;i<24&&!(px>0);i++){await page.waitForTimeout(250);c=await noteCanvas();
          if(c&&c.backend==='2d')px=await page.evaluate(()=>{const c=document.querySelector('canvas[data-rhythm-note-backend]'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let k=3;k<d.length;k+=16)if(d[k]>0)n++;return n;});}
        ok(`[${label}] 作り直した canvas にノーツが描かれている`,c&&c.backend==='2d'&&c.w>1&&c.h>1&&px>0,`${JSON.stringify(c)}・${px}画素`);
      }
      if(kind==='normal'){
        const first=await noteCanvas();
        await page.setViewportSize({width:844,height:390});await page.waitForTimeout(900);const wide=await noteCanvas();
        await page.setViewportSize({width:390,height:844});await page.waitForTimeout(900);const back=await noteCanvas();
        ok(`[${label}] 画面を回して戻しても、描き込み先が 1×1 のままにならない`,wide&&wide.w>1&&wide.h>1&&back&&back.w===first.w&&back.h===first.h&&back.backend==='webgl',`${JSON.stringify(first)} → ${JSON.stringify(wide)} → ${JSON.stringify(back)}`);
        const hide=v=>page.evaluate(x=>{Object.defineProperty(document,'visibilityState',{get:()=>x,configurable:true});Object.defineProperty(document,'hidden',{get:()=>x==='hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));},v);
        await hide('hidden');await page.waitForTimeout(700);await hide('visible');await page.waitForTimeout(700);
        const seen=await noteCanvas(),alive=await page.evaluate(()=>!document.querySelector('canvas[data-rhythm-note-backend]').getContext('webgl').isContextLost());
        ok(`[${label}] 裏へ回して戻っても、描き込み先が残っている`,seen&&seen.w===first.w&&seen.h===first.h&&alive,JSON.stringify(seen));
        // 曲をやめたら、描き込み先を 1×1 にしてから手放す(2026-12-22)。順番が逆だと iPhone で面がごみ集めまで残り、次の曲の山に重なる
        const rel=await page.evaluate(()=>{
          const c=document.querySelector('canvas[data-rhythm-note-backend]'),gl=c.getContext('webgl'),lose=gl.getExtension('WEBGL_lose_context');
          const before=c.width,orig=lose.loseContext.bind(lose);let atLose=null;lose.loseContext=()=>{atLose=`${c.width}x${c.height}`;orig();};
          RHYTHM_CANVAS_RENDERER.release();
          return {before,atLose,lost:gl.isContextLost()};
        });
        ok(`[${label}] 手放す前に描き込み先を 1×1 にしている`,rel.before>1&&rel.atLose==='1x1'&&rel.lost,JSON.stringify(rel));
      }
      ok(`[${label}] 実行時エラーが出ていない`,errors.length===0,errors.slice(0,2).join(' / '));
      await page.close();
    }
  }catch(e){ok('最後まで確かめられた',false,String(e).slice(0,200));}
  finally{if(browser)await browser.close();server.close();}
  console.log(failed?`\n${failed}件のNGがあります`:'\nすべてOK');
  process.exit(failed?1:0);
})();
