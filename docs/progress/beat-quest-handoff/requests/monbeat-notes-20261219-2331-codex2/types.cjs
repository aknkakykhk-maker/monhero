'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const source=require('./extra.cjs')(require('./view.cjs').renderScript(fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8')));
async function layout(w){
 const land=w===844;
 const names=['タップ','同時押し','長押し','スライド','CHAIN SLIDE','フリック ↑','フリック ←','フリック →','終点フリック','モンスター','空中タップ','空中の帯','地上の帯','空の判定線','空中 ↑','空中 ←','空中 →','空中の終点','きき','必殺'];
 const steps=['base','ring','prism'],labels=['現在','① 星環','② 星晶'];
 document.head.innerHTML='<meta charset="utf-8"><style>'+ `
 *{box-sizing:border-box}
 body{font-family:Arial,"Noto Sans CJK JP",sans-serif;background:#091225;color:#f6faff;margin:0;padding:12px;font-variant-numeric:tabular-nums;--unit:${w===320?60:land?86:78}px}
 header,footer,div{display:flex;justify-content:space-between;align-items:center}
 main{display:grid;grid-template-columns:${land?'1fr 1fr':'1fr'};gap:16px}
 h1{margin:0;font-size:${land?19:15}px;letter-spacing:.05em}
 header{padding:2px 0 7px;color:#ffe5ae}
 header b,footer{font-size:${land?12:10}px;color:#9eb4d1}
 section{border:1px solid #344666;border-radius:8px;overflow:hidden}
 div{display:grid;grid-template-columns:1fr repeat(3,var(--unit));background:#101d36;border-top:1px solid #2b3952}
 div:first-child{border:none;line-height:30px;background:#1a2d49;position:sticky;top:0}
 div:nth-child(2n){background:#142440}
 span{font-size:${w===320?10:11}px;font-weight:bold;text-align:center;letter-spacing:.015em}
 span:nth-child(3){color:#93fff3}span:nth-child(4){color:#ffe3a3}
 strong{padding-left:9px;font-size:${w===320?10:12}px}
 canvas{width:var(--unit);height:calc(var(--unit) * 56 / 72);margin:0;display:block;background:linear-gradient(90deg,transparent 0 49.5%,#90caff11 49.5% 50.5%,transparent 50.5%)}
 canvas+canvas{border-left:1px solid #344666}
 footer{padding-top:10px}
 `+'</style>';
 document.body.innerHTML='<header><h1>星渡りの夜　ノーツ図鑑</h1><b>20 種　／　幅 '+w+'</b></header><main></main><footer>ゲーム内の見本 14 種と、空中・特殊 6 種　　比較用</footer>';
 const counters={},ops=['drawImage','fill','stroke','fillRect','strokeRect','clearRect','fillText','strokeText','putImageData'];
 const proto=CanvasRenderingContext2D.prototype;
 let count=0;
 for(const op of ops){const fn=proto[op];proto[op]=function(...args){count++;return fn.apply(this,args)}}
 let column;
 for(const [i,kind] of legend.entries()){
  if(i===0||land&&i===10){
   column=document.createElement('section');
   column.innerHTML='<div><strong>種類</strong>'+labels.map(n=>'<span>'+n+'</span>').join('')+'</div>';document.querySelector('main').append(column);
  }
  const row=document.createElement('div');column.append(row);row.innerHTML='<strong>'+names[i]+'</strong>';
  const measures={};
  for(const name of steps){
   window.skin=name;
   const canvas=document.createElement('canvas');row.append(canvas);
   canvas.width=Math.round(canvas.clientWidth*2);canvas.height=Math.round(canvas.width*56/72);
   const c=canvas.getContext('2d');
   const run=()=>{
    ink.reset();c.clearRect(0,0,canvas.width,canvas.height);count=0;
    if(!swatch(c,kind,canvas.width,canvas.height))throw Error(name+' '+kind);
    if(count===0||!c.getImageData(0,0,canvas.width,canvas.height).data.some((x,i)=>i%4===3&&x))throw Error('empty '+kind);
    return count;
   };
   const first=run(),warm=run();if(warm!==run())throw Error('unstable '+kind);
   measures[name]={first,warm};
  }
  counters[kind]={name:names[i],...measures};
 }
 await document.fonts.ready;
 return counters;
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
  for(const width of [390,320,844]){
   const p=await b.newPage({viewport:{width,height:width===390?844:width===844?390:568},deviceScaleFactor:2});
   p.on('pageerror',e=>console.error(e));
   await p.route('**/*',r=>r.abort());
   await p.setContent('<body></body>');
   await p.addScriptTag({content:source});
   await p.addScriptTag({path:path.join(__dirname,'ink.js')});
   const counters=await p.evaluate(layout,width);
   assert.equal(Object.keys(counters).length,20);
   if(width===390)console.log(Object.entries(counters).map(([key,o])=>[key,o.base.warm,o.ring.warm,o.prism.warm]));
   fs.writeFileSync(path.join(__dirname,'screens','types-'+width+'.json'),JSON.stringify(counters,null,2)+'\n');
   await p.screenshot({path:path.join(__dirname,'types-'+width+'.png'),fullPage:true});
   await p.close();
  }
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
