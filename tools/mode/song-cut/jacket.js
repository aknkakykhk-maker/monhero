#!/usr/bin/env node
// 渡された写真に、曲名と作者の字だけを入れてジャケットにする(決まりは .claude/skills/song-short-cut/SKILL.md「ジャケット」)。
//
//   node tools/mode/song-cut/jacket.js --photo 写真.jpg --title さよならの前に --artist AAA --fonts <字体を入れた場所> --out jacket.jpg
//     [--crop 左,上,一辺]  正方形に切る場所(元の写真の画素)。書かなければ真ん中
//     [--title-y 89] [--artist-pos 94,9]  字の真ん中の高さ・作者の右端と高さ(どれも一辺を100とした値)。顔・髪に重ならない所へ動かす
//     [--bright 1]  明るさ(0.8〜1.2)   [--shade 0.8]  字の後ろの暗がりの濃さ(0〜1)
// 写真に手を入れるのは切り抜き・明るさ・字の後ろの暗がりだけ。拡大はしない。字体は npm の @fontsource(リポジトリに足さない)。
'use strict';
const fs=require('fs'),path=require('path');
const argOf=(k,d)=>{const i=process.argv.indexOf(k);return i>=0?process.argv[i+1]:d;};
const photo=argOf('--photo'),title=argOf('--title'),artist=argOf('--artist',''),fonts=argOf('--fonts'),out=argOf('--out');
if(!photo||!title||!fonts||!out){console.error('--photo --title --fonts --out を付ける');process.exit(1);}
const num=(k,d,lo,hi)=>{const v=Number(argOf(k,d));if(!Number.isFinite(v)||v<lo||v>hi){console.error(`${k} は ${lo}〜${hi}`);process.exit(1);}return v;};
const bright=num('--bright',1,.8,1.2),shade=num('--shade',.8,0,1),titleY=num('--title-y',89,5,95);
const [ax,ay]=argOf('--artist-pos','94,9').split(',').map(Number);
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const css=f=>{const p=path.join(path.resolve(fonts),'node_modules/@fontsource',f);if(!fs.existsSync(p)){console.error('字体が無い: '+p);process.exit(1);}return `<link rel=stylesheet href="file://${p}">`;};
(async()=>{
  const sharp=require('../../node_modules/sharp'),{chromium}=require('../../node_modules/playwright');
  const turned=await sharp(photo).rotate().toBuffer({resolveWithObject:true}),{width:w,height:h}=turned.info,side=Math.min(w,h);
  const [left,top,size]=(argOf('--crop')||`${Math.floor((w-side)/2)},${Math.floor((h-side)/2)},${side}`).split(',').map(Number);
  if(![left,top,size].every(Number.isInteger)||left<0||top<0||left+size>w||top+size>h){console.error(`--crop が写真(${w}x${h})からはみ出す`);process.exit(1);}
  const base=(await sharp(turned.data).extract({left,top,width:size,height:size}).modulate({brightness:bright}).png().toBuffer()).toString('base64');
  const px=v=>(v*size/100).toFixed(1)+'px',chars=[...title].length,fs1=Math.min(10,84/(chars*1.1)),down=titleY>50;
  const html=`<meta charset=utf8>${css('shippori-mincho/500.css')}${css('cormorant-garamond/500.css')}
<style>*{margin:0}body{width:${size}px;height:${size}px;position:relative;overflow:hidden;background:url(data:image/png;base64,${base})}div{position:absolute}
.v{inset:0;background:linear-gradient(to ${down?'bottom':'top'},transparent 55%,rgba(20,10,28,${shade}) 100%)}
.t{left:0;right:0;top:${px(titleY)};transform:translateY(-50%);text-align:center;font:500 ${px(fs1)}/1 'Shippori Mincho';color:#fff;letter-spacing:.1em;text-indent:.1em;white-space:nowrap;text-shadow:0 0 ${px(2.2)} rgba(20,8,28,.8),0 0 ${px(.4)} rgba(20,8,28,.6)}
.a{right:${px(100-ax)};top:${px(ay)};transform:translateY(-50%);font:500 ${px(6.5)}/1 'Cormorant Garamond','Shippori Mincho';color:#fff;letter-spacing:.2em;margin-right:-.2em;text-shadow:0 0 ${px(1.8)} rgba(20,8,28,.85)}</style>
<div class=v></div><div class=t>${esc(title)}</div><div class=a>${esc(artist)}</div>`;
  const page0=path.join(require('os').tmpdir(),`jacket-${process.pid}.html`);fs.writeFileSync(page0,html);
  const own='/opt/pw-browsers/chromium',b=await chromium.launch(fs.existsSync(own)?{executablePath:own}:{});
  try{
    const p=await b.newPage({viewport:{width:size,height:size}});
    await p.goto('file://'+page0);await p.evaluate(()=>document.fonts.ready);
    if(!await p.evaluate(t=>document.fonts.check("20px 'Shippori Mincho'",t),title))throw new Error('字体を読めなかった');
    const over=await p.evaluate(()=>[...document.querySelectorAll('.t,.a')].some(e=>{const r=document.createRange();r.selectNodeContents(e);const q=r.getBoundingClientRect();return q.left<0||q.top<0||q.right>innerWidth||q.bottom>innerHeight;}));
    if(over)throw new Error('字がはみ出した。--title-y か --artist-pos を直す');
    await sharp(await p.screenshot({type:'png'})).jpeg({quality:95,mozjpeg:true}).toFile(out);
    console.log(`書いた: ${out}(${size}x${size})。字が顔・髪に重なっていないか、目で見て確かめる`);
  }finally{await b.close();fs.unlinkSync(page0);}
})().catch(e=>{console.error('NG: '+e.message);process.exit(1);});
