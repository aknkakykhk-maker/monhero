'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const at=(...a)=>path.join(__dirname,...a);
const source=require('./extra.cjs')(require('./view.cjs').renderScript(fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8')));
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
    ['wings',950,390,'天翔る翼','transition']]){
   const land=w===844;
   const caption=({
    flick:'空中の左右フリック。赤い板のすぐ上に通常と同じ矢印',
    end:'空中スライドの終点。ピンクの三角が上フリックの合図',
    hit:'地上の判定線に沿って光る輪と星',
    transition:'上下のレーンをまたぐスライド。位置と流れは同じ',
    near:'空中の判定線に近づく赤いスカイタップと白い翼',
    chord:'地上は水色に輪、空中は深い赤に翼。地上と空中の同時押し',
    slide:'スライドの帯は現行と同じ。地上は青、空中はピンクと白い芯'
   })[file]||'上は紫の縁のある空中レーン、下は水色の地上レーン';
   const panels=(['flick','hit','end','near'].includes(file)?['depth','facet']:['base','facet']).map(s=>{
    const label={base:'現行版',depth:'前回の試作',facet:'今回の試作'}[s];
    const mark={base:'',depth:'',facet:'星渡りの夜'}[s];
    const image=fs.readFileSync(at('shots',[song,w,s,n].join('-')+'.png')).toString('base64');
    return '<section><b>'+label+'<em>'+mark+'</em></b><img width="'+w+'" src="data:image/png;base64,'+image+'"></section>';
   });
   const width=36+(land?w:w*panels.length+(panels.length-1)*12);
   await start(width,'<header><h1>星渡りの夜　／　HELL</h1><i>'+title+'　　'+(n/60).toFixed(3)+' s　　幅 '+w+'</i></header><main style="flex-direction:'+(land?'column':'row')+'">'+panels.join('')+'</main><footer>同じ譜面・同じ時刻　　'+caption+'</footer>');
   await shot(file);
  }
  await start(466,'<header><h1>空中と地上の見分け方</h1><i>星渡りの夜　／　HELL</i></header><article><div class="line"><span>種類</span><span>現行版</span><span>今回の試作</span></div></article><footer>金はモンスター、深い赤はスカイ、ピンクの三角は上フリック。</footer>');
  await p.addScriptTag({content:source});
  await p.addScriptTag({path:at('ink.js')});
  const labels=await p.evaluate(()=>{
    const kinds=[];
    for(const [i,label] of [[9,'モンスター'],[0,'地上タップ'],[10,'スカイタップ'],[5,'上フリック'],[14,'空中の上フリック'],[15,'空中の左フリック'],[16,'空中の右フリック'],[17,'空中の終点'],[2,'長押し'],[3,'スライド'],[4,'チェイン'],[12,'地上の帯'],[11,'空中の帯'],[13,'空中の判定線']]){
     const row=document.createElement('div');row.className='line';row.innerHTML='<span>'+label+'</span>';document.querySelector('article').appendChild(row);
     let original;
     for(const style of ['base','facet']){
       window.skin=style==='base'?'base':'ring';window.gold=false;window.depthView=style==='facet';ink.reset();
       const c=document.createElement('canvas');row.append(c);c.width=390;c.height=240;
       const g=c.getContext('2d');g.translate(41,0);
       if(!swatch(g,legend[i],308,240))throw Error('Missing swatch '+legend[i]);
       if([9,11,12].includes(i)){
         const pixels=g.getImageData(0,0,c.width,c.height).data;
         if(!pixels.some((v,k)=>k%4===3&&v>0))throw Error('Empty swatch '+legend[i]);
         if(style==='base')original=pixels;
         else if(!pixels.every((v,k)=>v===original[k]))throw Error('Swatch changed '+legend[i]);
       }
     }
     kinds.push(legend[i]);
    }
    return kinds;
  });
  console.log(labels);assert.equal(labels.length,14);
  await shot('guide');
  await p.evaluate(()=>{
    [...document.querySelectorAll('.line')].forEach((r,i)=>{if(i&&![3,4,5,6,7,8].includes(i))r.remove()});
    document.querySelector('h1').textContent='空中のフリック';
    document.querySelector('footer').textContent='赤い板は空中。矢印の向きは地上と同じ。白い翼はタップ。';
  });
  await shot('arrows');
 }finally{await b.close()}
}
run().catch(e=>{console.error(e);process.exit(1)});
