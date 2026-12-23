// 帯の字だけを替える: 帯の字の無い元(coming-soon/*-obi-kara.png)の上へ、予告と同じ帯を重ねて撮る。
// 使い方: node band.js <coming-soon のフォルダ> <Reggae One の ttf> <出力先> <大きい字> <小さい英字>
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const [SRC,FONT,OUT,JA,EN]=process.argv.slice(2);
// 下の2行は coming-soon/src/lib.js の写し(字だけを引数にした)
const G=(t,x,y,s,o={})=>`<span class="w" style="left:${x}px;top:${y}px;font-size:${s}px;line-height:1.1;transform:skewX(-9deg);${o.st||''}"><b style="position:absolute;font-weight:400;color:#0b1560;-webkit-text-stroke:${s*.26}px #0b1560;left:0;top:${s*.05}px">${t}</b><b style="position:absolute;font-weight:400;color:#a02c04;-webkit-text-stroke:${s*.075}px #a02c04;left:0;top:${s*.045}px">${t}</b><b class="g" style="position:relative;font-weight:400">${t}</b></span>`;
const band=(w,y,h,ja,en)=>{const n=[...ja].length,s=h*.55,W=s*n+h*.1*(n-1);return `<div style="position:absolute;left:0;top:${y}px;width:${w}px;height:${h}px;background:linear-gradient(#0b1046,#070a30);border-top:3px solid #d9a441;z-index:9"></div><div style="position:absolute;z-index:10;left:0;top:${y+h*.06}px;width:${w}px;height:${h}px">${G(ja,(w-W)/2,0,s,{st:`letter-spacing:${h*.1}px`})}<span style="position:absolute;top:${h*.70}px;width:100%;text-align:center;font-size:${h*.165}px;letter-spacing:${h*.075}px;color:#ffdf83">${en}</span>${[0,1].map(i=>`<i style="position:absolute;top:${h*.42}px;${i?'right':'left'}:${w*.07}px;width:${(w-W)/2-w*.07-34}px;height:2px;background:linear-gradient(${i?270:90}deg,#d9a44100,#e8b84c)"></i>`).join('')}</div>`};
const url=(f,t)=>`data:${t};base64,${fs.readFileSync(f).toString('base64')}`;
(async()=>{const b=await chromium.launch();for(const [k,w,h,y,bh] of [['wide',1200,600,528,72],['square',1024,1024,901,123]]){
 const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:2});
 await p.setContent(`<meta charset=utf8><style>@font-face{font-family:R;src:url(${url(FONT,'font/ttf')})}*{margin:0;box-sizing:border-box}body{position:relative;overflow:hidden;font-family:R;width:${w}px;height:${h}px}.w{position:absolute;white-space:nowrap}.g{background:linear-gradient(#fff6b8,#ffd53e 40%,#ffb312 65%,#ff8c08);-webkit-background-clip:text;color:#0000;-webkit-text-stroke:0}</style><img src="${url(path.join(SRC,k+'-obi-kara.png'),'image/png')}" style="position:absolute;left:0;top:0;width:${w}px">${band(w,y,bh,JA,EN)}`);
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);await p.screenshot({path:path.join(OUT,k+'.png')});}
 await b.close();})();
