// 合体技の一覧の「だれか分からない影」を作る(社長 r1226-331)。元の1枚(base.png・色なし)に、属性の色・?・属性の印を焼いて7枚にする
//   node make.js [元の絵.png] … ぽっけの絵が届いたら、それを渡して作り直す
'use strict';
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),ROOT=path.resolve(__dirname,'../../../..');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'base.png')).toString('base64'),jsx=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/39-beat-quest.jsx'),'utf8');
const pick=(n)=>new Function(`${jsx.match(new RegExp(`const ${n} = Object\\.freeze\\(\\{[\\s\\S]*?\\n\\}\\);`))[0]};return ${n}`)();
const EL=pick('BEAT_QUEST_ELEMENTS'),MARK=pick('BEAT_QUEST_EL_MARK'),OUT=path.join(ROOT,'monster-hero/images/ui/beat-quest-combo');
(async()=>{const b=await chromium.launch(),p=await b.newPage();fs.mkdirSync(OUT,{recursive:true});
  for(const k of ['none',...Object.keys(EL)]){
    const url=await p.evaluate(async([src,color,mark])=>{const im=new Image();im.src='data:image/png;base64,'+src;await im.decode();const N=600,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');
      const t=document.createElement('canvas');t.width=t.height=N;const y=t.getContext('2d');y.drawImage(im,0,0,N,N);
      if(color){y.globalCompositeOperation='color';y.fillStyle=color;y.globalAlpha=.85;y.fillRect(0,0,N,N);y.globalAlpha=1;y.globalCompositeOperation='screen';const g=y.createLinearGradient(0,N*.3,0,N);g.addColorStop(0,color+'10');g.addColorStop(1,color+'b0');y.fillStyle=g;y.fillRect(0,0,N,N);y.globalCompositeOperation='destination-in';y.drawImage(im,0,0,N,N);}
      x.shadowColor=color||'#b9b2d8';x.shadowBlur=color?16:8;x.drawImage(t,N*.02,N*.02,N*.96,N*.96);x.shadowBlur=0;
      x.font='900 170px "Noto Serif CJK JP","Yu Mincho",serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.strokeStyle='#000';x.lineWidth=16;x.strokeText('?',300,205);x.fillStyle=color||'#d8d0f2';x.fillText('?',300,205);
      if(mark){x.save();x.translate(300,345);x.beginPath();x.arc(0,0,62,0,7);x.fillStyle='#0b0820';x.fill();x.lineWidth=9;x.strokeStyle=mark.color;x.stroke();x.scale(4,4);x.translate(-12,-12);const q=new Path2D(mark.d||mark.stroke);if(mark.d){x.fillStyle=mark.color;x.fill(q);}else{x.strokeStyle=mark.color;x.lineWidth=2.6;x.lineCap='round';x.stroke(q);}x.restore();}
      return c.toDataURL('image/webp',.95);},[src,k==='none'?'':EL[k].color,k==='none'?null:MARK[k]]);
    fs.writeFileSync(path.join(OUT,`who-${k}.webp`),Buffer.from(url.split(',')[1],'base64'));}
  const f=(k)=>`<img style="height:190px" src="data:image/webp;base64,${fs.readFileSync(path.join(OUT,`who-${k}.webp`)).toString('base64')}">`;
  await p.setViewportSize({width:1400,height:210});await p.setContent('<body style="margin:0;background:radial-gradient(60% 90%,#6d47c8,#171029)">'+['none',...Object.keys(EL)].map(f).join(''));await p.screenshot({path:process.env.LOOK||path.join(__dirname,'look.png')});await b.close();})();
