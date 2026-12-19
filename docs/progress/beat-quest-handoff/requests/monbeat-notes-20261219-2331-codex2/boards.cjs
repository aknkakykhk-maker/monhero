'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const dir=path.join(__dirname,'screens');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
 for(const w of process.argv[2]?[+process.argv[2]]:[390,844,320]){
  const h=w===390?844:w===844?390:568,land=w===844,pad=land?32:20,gap=land?30:16,W=w*3+pad*2+gap*2;
  for(const duo of ['compare','air','touch']){
  const p=await b.newPage({viewport:{width:W,height:100},deviceScaleFactor:1});
  const labels=['現在','①　星環　／　丸い輪と曲線','②　星晶　／　角と二重線'];
  const css=`
   *{box-sizing:border-box} body{background:#0c1120;color:#f5f7ff;padding:${pad}px;margin:0;font-family:Arial,"Noto Sans CJK JP",sans-serif}
   header,div,section{display:flex;align-items:center;justify-content:space-between}
   h1,h2,p{margin:0} h1{letter-spacing:.025em;font-size:${land?36:23}px}
   header p{font-size:${land?25:14}px;font-weight:700;color:#aebed5}
   section{border-top:1px solid #364157;padding-top:${land?20:14}px;margin-top:${land?20:14}px}
   section strong{color:#efc886;letter-spacing:.08em;font-size:${land?22:14}px}
   section span{color:#b8cbe1;letter-spacing:.025em;font-size:${land?23:14}px}
   h2{color:#d7dfec;font-size:${land?28:18}px;padding:8px 0 10px 0;font-weight:800}
   article{width:${w}px}article:nth-child(2) h2{color:#82f6e7}article:nth-child(3) h2{color:#ffc580}
   img{display:block;width:${w}px;height:${h}px}
  `;
  let html='<meta charset=utf-8><style>'+css+'</style><header><h1>星渡りの夜　ノーツとレーン</h1><p>'+w+' × '+h+'　／　HELL　　比較用試作</p></header>';
  for(const [group,title,name] of (duo==='touch'?[['touch','05　地上と空中の同時押し・空中の左フリック','Beyond the Same Sky　26.435 s']]:duo==='compare'?[['dense','01　同時押しと連打','MŪ：偽りの凱歌　25.800 s'],['chain','02　長押しと CHAIN SLIDE','「またね」のあとで　22.580 s']]:[['sky','03　地上から空中へ・フリック','BLACK SHOUT　14.460 s'],['pressed','04　2 本同時に押している間','「またね」のあとで　22.930 s']])){
   const prefix=path.join(dir,group+'-'+w);
   const rec=JSON.parse(fs.readFileSync(prefix+'.json'));
   assert(rec.trace.length>0&&rec.labels.length>0);
   html+='<section><strong>'+title+'</strong><span>'+name+'</span></section><div>';
   for(const [i,s] of ['base','ring','prism'].entries()){
    assert.deepEqual(rec.measure[s].a.positions,rec.geo);
    const png=fs.readFileSync(prefix+'-'+s+'.png');
    assert.equal(png.readUInt32BE(16),w*2);assert.equal(png.readUInt32BE(20),h*2);
    html+='<article><h2>'+labels[i]+'</h2><img src="data:image/png;base64,'+png.toString('base64')+'"></article>';
   }
   html+='</div>';
  }
  await p.setContent(html);
  await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
  await p.screenshot({path:path.join(__dirname,duo+'-'+w+'.png'),fullPage:true});
  await p.close();
  }
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
