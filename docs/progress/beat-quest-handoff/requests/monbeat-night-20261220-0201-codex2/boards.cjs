'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const at=(...a)=>path.join(__dirname,...a);
const style=`*{box-sizing:border-box}body{font-family:"Noto Sans CJK JP",Arial,sans-serif;margin:0;padding:18px;background:#080f21;color:white;font-variant-numeric:tabular-nums}
h1,b,header,.line{display:flex;align-items:center;justify-content:space-between;margin:0}
h1{font-size:21px;font-weight:800;letter-spacing:.045em;color:#ffefc8}
header{margin-bottom:14px}header i{font-size:13px;font-weight:600;letter-spacing:.04em;font-style:normal;color:#abb9d3}
main{display:flex;gap:12px}b{font-size:15px;font-weight:700;margin-bottom:8px;color:#cddbf3}b em{font-size:11px;font-weight:600;font-style:normal;color:#aab7d4}
section:last-child b,section:last-child em{color:#ffe583}
img{display:block;border-top:3px solid #7a8dba}section:last-child img{border-color:#ffde59}
footer{font-size:13px;color:#a9bad9;margin-top:14px}
.line{height:83px;border-top:1px solid #283955;background:#0c1930;padding:0 14px}.line:nth-child(odd){background:#10213c}
.line span{width:137px;font-size:15px;font-weight:700}
.line span:last-child{color:#ffe583}
.line canvas{width:130px;height:80px}
.line:first-child{height:40px;background:#172744}.line:first-child span+span{text-align:center;width:130px;color:#c4d6f6}
.line:first-child span:last-child{color:#ffdf65}`;
async function run(){
 const b=await pw.chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
  const p=await b.newPage({deviceScaleFactor:1.5});
  await p.route('**/*',r=>r.abort());
  const start=async(w,body)=>{
    await p.setViewportSize({width:w,height:200});
    await p.setContent('<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>'+style+'</style></head><body>'+body+'</body></html>');
    await p.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.images).map(im=>im.decode()))});
  };
  const shot=name=>p.screenshot({path:at(name+'.png'),fullPage:true});
  if(!process.env.LEGEND_ONLY)for(const [song,n,w,title,file] of [['wings',741,390,'天翔る翼','portrait'],['wings',812,390,'天翔る翼','near'],['wings',741,320,'天翔る翼','small'],['wings',741,844,'天翔る翼','landscape'],['cross',868,390,'BLACK SHOUT','slide'],['chord',1585,390,'Beyond the Same Sky','chord'],
    ['duet',8811,390,'Beyond the Same Sky short','flick'],
    ['sweet',467,390,'Sweet trap or spicy bullet','end'],
    ['sweet',494,390,'Sweet trap or spicy bullet','hit'],
    ['dense',1515,390,'MŪ　偽りの凱歌','dense'],['wings',950,390,'天翔る翼','transition']]){
   const land=w===844;
   const caption=({
    dense:'HELL の密集区間。ノーツの中心と判定線を維持',
    flick:'空中の左右フリック。赤い板のすぐ上に通常と同じ矢印',
    end:'空中スライドの終点。ピンクの三角が上フリックの合図',
    hit:'地上の判定線に沿って光る輪と星',
    transition:'上下のレーンをまたぐスライド。位置と流れは同じ',
    near:'空中の判定線に近づく赤いスカイタップと白い翼',
    chord:'地上は水色に輪、空中は深い赤に翼。地上と空中の同時押し',
    slide:'スライドの帯は現行と同じ。地上は青、空中はピンクと白い芯'
   })[file]||'上は紫の縁のある空中レーン、下は水色の地上レーン';
   const panels=['base','facet'].map(s=>{
    const label={base:'反映前',facet:'反映後'}[s];
    const mark={base:'',facet:'星渡りの夜'}[s];
    const image=fs.readFileSync(at('shots',[song,w,s,n].join('-')+'.png')).toString('base64');
    return '<section><b>'+label+'<em>'+mark+'</em></b><img width="'+w+'" src="data:image/png;base64,'+image+'"></section>';
   });
   const width=36+(land?w:w*panels.length+(panels.length-1)*12);
   await start(width,'<header><h1>星渡りの夜　／　HELL</h1><i>'+title+'　　'+(n/60).toFixed(3)+' s　　幅 '+w+'</i></header><main style="flex-direction:'+(land?'column':'row')+'">'+panels.join('')+'</main><footer>同じ譜面・同じ時刻　　'+caption+'</footer>');
   await shot(file);
  }
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
