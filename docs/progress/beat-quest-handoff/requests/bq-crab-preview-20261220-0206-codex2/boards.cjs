'use strict';
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const dir=process.env.ART||path.resolve(__dirname,'../bq-ep51-sand-shelf-crab-20261219-chappy');
const loc=f=>path.resolve(__dirname,f);
const image=(f,w)=>'<img width="'+w+'" src="data:image/'+path.extname(f).slice(1)+';base64,'+fs.readFileSync(f).toString('base64')+'">';
const ref='monster-hero/images/monsters/bq3-sand-crab.png',newArt=path.join(dir,'bq6-sand-shelf-crab.webp');
const cases=[['current',51,'第51話　現行',ref],['candidate',51,'第51話　候補',newArt],['candidate',56,'第56話　変更なし',ref]];
const css='*{box-sizing:border-box}body{margin:0;padding:22px;background:#101d26;color:#f8f3e8;font:500 16px "Noto Sans CJK JP",sans-serif}h1{margin:0 0 14px;font-size:21px;display:flex;align-items:center;justify-content:space-between}small{font-size:14px;color:#adbfca}main{display:flex;gap:14px}section{flex:1;text-align:center}b{display:block;text-align:left;border-top:2px solid #6d899c;font-size:16px;padding:7px 0 9px}section:nth-child(2) b{border-color:#f5cd78;color:#f5cd78}img{display:block;margin:auto}.sample{margin:0 0 10px;display:grid;place-items:center}p{font-size:14px;margin:4px 0 10px;color:#beced5}footer{margin-top:12px;font-size:15px;color:#c4d4dd}';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
 const p=await b.newPage({deviceScaleFactor:1});
 await p.route('**/*',r=>r.abort());
 async function shot(file,w,title,sub,body,footer,land=false){
  await p.setViewportSize({width:w,height:120});
  await p.setContent('<!doctype html><html lang="ja"><meta charset="utf-8"><style>'+css+'</style><body><h1>'+title+'<small>'+sub+'</small></h1><main style="flex-direction:'+(land?'column':'row')+'">'+body+'</main><footer>'+footer+'</footer></body></html>');
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))});
  await p.screenshot({path:loc(file+'.png'),fullPage:true});
 }
 const sample=cases.map(([,no,title,f])=>'<section><b>'+title+'</b>'+[[32,'#cdbc99'],[32,'#203744'],[56,'#cdbc99'],[188,'#f2e6cc']].map(([size,bg])=>'<p>'+size+' px</p><div class="sample" style="height:'+(size+16)+'px;background:'+bg+'">'+image(f,size)+'</div>').join('')+'</section>').join('');
 await shot('icons',738,'砂棚の小ガニ　／　縮小比較','画像の幅は原寸表示時の値',sample,'候補の目印は右上の藍色の布。第56話は大きなはさみの下にかばん。');
 for(const w of [390,320,844])for(const s of ['map','battle']){
   const land=w===844;
   const content=cases.map(([mode,no,title])=>'<section><b>'+title+'</b>'+image(loc([w,mode,no,s].join('-')+'.png'),w)+'</section>').join('');
   await shot(s+'-'+w,(land?w:w*3+28)+44,'砂の楽市　／　'+(s==='map'?'地図の名札':'山場の戦闘'),w+' × '+(land?390:w===320?568:844),content,'第6章の第1話が通算第51話、第6話が通算第56話。候補は第51話の絵だけを差し替えたもの。',land);
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
