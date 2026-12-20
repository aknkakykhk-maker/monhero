'use strict';
const fs=require('node:fs'),p=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const here=__dirname;
const run=async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader']});
 try{
 for(const k of ['base','changed'])for(const cfg of [
   {renderer:'WebGL',settings:'standard',sky3d:true,expectBackend:'webgl'},
   {renderer:'WebGL',settings:'custom',sky3d:true,expectBackend:'webgl'},
   {renderer:'Canvas',settings:'standard',sky3d:true,expectBackend:'2d'}]){
   const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
   await ctx.route('**/*',r=>r.fulfill({body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="frame"><canvas width="844" height="390" style="background:#172b44"></canvas></div>',contentType:'text/html'}));
   const page=await ctx.newPage(),err=[];page.on('pageerror',e=>err.push(e.message)); await page.goto('https://stageprobe.test/');
   let src=fs.readFileSync(p.join(here,k,'monster-hero/data/rhythm-mode.js'),'utf8');
   src=src.replace("      nightArt.head(ctx,note,kind,style,cx,cy,w,h,opts);","      window.groundNight++;nightArt.head(ctx,note,kind,style,cx,cy,w,h,opts);")
          .replace("    if(drawSkyCube3d(hd,opts))return;","    if(drawSkyCube3d(hd,opts)){window.airCube++;return;}")
          .replace("    // 奥の箱ほど枠・面を少し暗く","    window.airOld++; // 奥の箱ほど枠・面を少し暗く")
          .replace("return true;\n  };\n  // 案1(案3の1段目)","window.airTube++;return true;\n  };\n  // 案1(案3の1段目)");
   await page.addScriptTag({content:src});
   const res=await page.evaluate(cfg=>{
     window.groundNight=window.airCube=window.airOld=window.airTube=0;
     RHYTHM_VIEW_ROTATION.set(90);
     const f=document.querySelector('#frame');for(const [k,v] of Object.entries(RHYTHM_VIEW_ROTATION.frameStyle())) if(typeof v==='string'||typeof v==='number')f.style.setProperty(k.startsWith('--')?k:k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),v);
     if(cfg.sky3d)localStorage.setItem('mh_rhythm_sky_note_look_v1','3d');
     if(cfg.settings==='custom'){rhythmApplyNotePalette('NEON');rhythmApplyNoteShape('ROUND');}
     const c=document.querySelector('canvas');
     const R=RHYTHM_CANVAS_RENDERER;
     R.attach(c,{webgl:cfg.renderer==='WebGL'});
     const rect=RHYTHM_VIEW_ROTATION.rectOf(c);
     if(!R.ready||!R.begin(rect,{dpr:1,nowMs:1000,glowLevel:'NORMAL'})) throw new Error('Renderer not ready');
     R.drawNote({type:'TAP',timeMs:1100,lane:2,skyHeight:0},{head:{cx:400,cy:245,w:140,h:20}},{depthScale:1});
     R.drawNote({type:'TAP',timeMs:1150,lane:3,skyHeight:1},{head:{cx:480,cy:120,w:140,h:20},skyShadow:{cx:480,cy:200,w:140,h:20}},{depthScale:1});
     R.drawNote({type:'SLIDE',timeMs:1100,endTimeMs:1500,lane:1,slidePoints:[{timeMs:1100,lane:1,sky:0},{timeMs:1300,lane:1,sky:1},{timeMs:1500,lane:2,sky:1}]},{
       head:{cx:250,cy:220,w:134,h:20},slide:[{l0:185,r0:315,y0:220,l1:236,r1:324,y1:145,t0:1100,t1:1300,sky:0},{l0:236,r0:324,y0:145,l1:270,r1:330,y1:93,t0:1300,t1:1500,sky:1}]
     },{depthScale:1});
     R.end();
     return {w:rect.width,h:rect.height,angle:RHYTHM_VIEW_ROTATION.get(),backend:R.backend,sky3d:R.sky3d,groundNight,airCube,airOld,airTube};
   },cfg);
   assert.deepEqual(err,[]);
   assert.equal(res.backend,cfg.expectBackend);
   assert.equal(res.sky3d,cfg.renderer==='WebGL');assert.equal(res.airCube,cfg.renderer==='WebGL'?1:0);assert.equal(res.airTube,cfg.renderer==='WebGL'?1:0);
   assert.equal(res.airOld,cfg.renderer==='Canvas'?1:0);
   assert.equal(res.groundNight,k==='changed'&&cfg.settings==='standard'?1:0);
   console.log(JSON.stringify({k,cfg,res,err}));

   await ctx.close();
 }
 }finally{await b.close();}
};
run().catch(e=>{console.error(e);process.exitCode=1});
