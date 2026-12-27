// 背景だけの再測定。演奏全体の測定とは分け、GPU の読み戻しも別に行う。
// node tools/mode/beat-light-stage.js <変更前のルート> <変更後のルート> > stage.json
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
// 「派手」の定常区間でも測る。レーザー・ペンライトは「ライブ」にだけある。
const steady=process.env.STEADY==='1';

async function setup(page,root){
  const text=fs.readFileSync(path.join(root,'monster-hero/src/parts/30-rhythm-play.jsx'),'utf8');
  const a=text.indexOf('const RHYTHM_STAGE_BEAM_COLORS='), b=text.indexOf('const rhythmAutoQualityMemory=');
  assert(a>=0&&b>a);
  await page.addScriptTag({content:text.slice(a,b)});
  await page.evaluate(()=>{
    // 絵の差し替えと透明部も確かめるための規則柄。
    const art=document.createElement('canvas');
    art.width=art.height=24;
    const g=art.getContext('2d');
    for(let i=0;i<576;i++){
      g.fillStyle='rgba('+[i%256,(i*31)%256,(i*19)%256,(i%5)/4]+')';
      g.fillRect(i%24,Math.floor(i/24),1,1);
    }
    const cv=document.createElement('canvas');
    const stage=rhythmCreateStageGL(cv);
    if(!stage)throw Error('背景の初期化に失敗');
    const gl=cv.getContext('webgl');
    let draws=0,alloc=0,bytes=0;
    const draw=gl.drawArrays.bind(gl),tex=gl.texImage2D.bind(gl);
    gl.drawArrays=(...a)=>{draws++;draw(...a);};
    gl.texImage2D=(...a)=>{
      if(a.length===9&&a[8]===null){alloc++;bytes+=a[3]*a[4]*4;}
      tex(...a);
    };
    const pull=all=>{
      const w=all?cv.width:1,h=all?cv.height:1,p=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);
      if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('描画エラー');
      return p;
    };
    const frame=(w,h,scale,t,sparks='MANY',live=true,fx=true)=>{
      const artA=Math.min(1,t/800)*.65;
      stage.draw({w,h,scale,timeMs:t,artA,fx,tier:1,sparks,
        live:live?{beats:t/500,bar:4,pulse:Math.exp(-(t%500)/240)}:null});
    };
    window.run=(steady,warm=false)=>{
      if(!steady||warm)stage.setArt(art);
      draws=alloc=bytes=0;
      const start=performance.now();
      for(let i=0;i<60;i++)frame(390,844,1,(steady?2000:0)+i*1000/30,'MANY',!steady);
      const sent=performance.now();
      pull(false);
      return {draws,alloc,bytes,submitMs:+(sent-start).toFixed(3),totalMs:+(performance.now()-start).toFixed(3)};
    };
    window.pixels=async()=>{
      const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
      const values=[];
      for(const [w,h,d] of [[390,844,1],[844,390,1.5],[320,568,1.25]]){
        for(const sparks of ['NONE','FEW','MANY']){
          for(const t of [0,33,355,799,800,1440,8999,9000,14400,15999,16000]){
            frame(w,h,d,t,sparks,t!==355&&t!==9000,t!==0);
            const data=pull(true);
            if(!data.some(x=>x))throw Error('全面が空');
            values.push(await hash(data));
          }
        }
      }
      return values;
    };
  });
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--host-resolver-rules=MAP * ~NOTFOUND']});
  try{
    const players=[];
    for(const dir of process.argv.slice(2)){
      const page=await browser.newPage({serviceWorkers:'block'});
      await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
      await page.goto('https://stage.test/');
      await setup(page,dir);
      await page.evaluate(s=>run(s,true),steady);
      players.push(page);
    }
    assert(players.length===1||players.length===2);
    const rounds=[];
    for(let i=0;i<6;i++){
      const row=[];
      for(const k of players.keys()){
        const j=i%2?players.length-1-k:k;
        row[j]=await players[j].evaluate(s=>run(s),steady);
      }
      rounds.push(row);
    }
    const pixels=[];
    for(const p of players)pixels.push(await p.evaluate(()=>window.pixels()));
    assert.deepEqual(pixels[0],pixels.at(-1),'背景の画素差');
    console.log(JSON.stringify({version:browser.version(),steady,rounds,pixels:pixels[0]},null,2));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
