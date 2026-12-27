// 「だれか分からない影」を焼く(ぽっけの絵・r1226-343): node docs/progress/beat-quest-gattai-mitame-2026-12-28/yaku/kage.js
// 元の絵は描き直さない。余白を切って縮め、属性の色(マントの色みだけ。陰と縁の光は元の明るさのまま)・?(顔の黒い所の中)・属性の印を焼いて7枚。後ろに淡い霧の明かりを敷き、暗い所でも輪郭が出る
'use strict';
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),ROOT=path.resolve(__dirname,'../../../..'),OUT=path.join(ROOT,'monster-hero/images/ui/beat-quest-combo');
const src=fs.readFileSync(path.join(ROOT,'tools/art-sources/beat-quest/combo-shadow/received/bq_combo_unknown.png')).toString('base64'),jsx=fs.readFileSync(path.join(ROOT,'monster-hero/src/parts/39-beat-quest.jsx'),'utf8');
const pick=(n)=>new Function(`${jsx.match(new RegExp(`const ${n} = Object\\.freeze\\(\\{[\\s\\S]*?\\n\\}\\);`))[0]};return ${n}`)(),EL=pick('BEAT_QUEST_ELEMENTS'),MARK=pick('BEAT_QUEST_EL_MARK');
(async()=>{const b=await chromium.launch(),p=await b.newPage();
  for(const k of ['none',...Object.keys(EL)]){
    const url=await p.evaluate(async([src,color,mark,gain])=>{const im=new Image();im.src='data:image/png;base64,'+src;await im.decode();
      const X=171,Y=128,W=657,H=842,K=520/H,cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})];}; // 絵の範囲 211,168〜788,950 に、明かりの分の余白を足した所
      const [t,y]=cv(W,H);y.drawImage(im,-X,-Y);
      if(color){const d=y.getImageData(0,0,W,H),a=d.data,n=parseInt(color.slice(1),16),c=[n>>16,n>>8&255,n&255],m=Math.max(...c);for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const v=Math.max(a[i],a[i+1],a[i+2])/255,w=Math.min(1,Math.max(0,(v-.07)/.07)) /* 顔の黒い所と線は色を付けない */,u=Math.min(1,(.1+(v-.07)*2.35)*gain),hi=Math.max(0,v-.34)*1.5;for(let j=0;j<3;j++)a[i+j]=a[i+j]*(1-w)+w*Math.min(255,(c[j]/m*.92+.0)*u*255+hi*255);}y.putImageData(d,0,0);}
      const [c,x]=cv(Math.round(W*K),520);x.scale(K,K);x.shadowColor=color||'#d9d6f6';x.shadowBlur=color?20:26;x.globalAlpha=1;x.drawImage(t,0,0);x.shadowBlur=0;x.drawImage(t,0,0);
      const cx=502-X;x.font='900 190px "Noto Serif CJK JP","Yu Mincho",serif';x.textAlign='center';x.textBaseline='alphabetic';const q=x.measureText('?'),h=q.actualBoundingBoxAscent+q.actualBoundingBoxDescent,z=156/h;x.save();x.translate(cx,432-Y);x.scale(z,z);x.fillStyle=color?'#fff2d8':'#d8d0f2';x.fillText('?',0,h/2-q.actualBoundingBoxDescent);x.restore();
      if(mark){x.save();x.translate(cx,668-Y);x.beginPath();x.arc(0,0,74,0,7);x.fillStyle='#120b1c';x.fill();x.lineWidth=10;x.strokeStyle='#f0cd78';x.stroke();x.scale(4.7,4.7);x.translate(-12,-12);const g=new Path2D(mark.d||mark.stroke);if(mark.d){x.fillStyle=mark.color;x.fill(g);}else{x.strokeStyle=mark.color;x.lineWidth=2.6;x.lineCap='round';x.stroke(g);}x.restore();}
      return c.toDataURL('image/webp',.9);},[src,k==='none'?'':EL[k].color,k==='none'?null:MARK[k],k==='light'?1.45:1]);
    const f=path.join(OUT,`who-${k}.webp`);fs.writeFileSync(f,Buffer.from(url.split(',')[1],'base64'));console.log(k,Math.round(fs.statSync(f).size/1024)+'KB');}
  if(process.env.LOOK){const u=(n)=>`data:image/webp;base64,${fs.readFileSync(path.join(OUT,n)).toString('base64')}`,row=(h)=>`<div style="display:flex;gap:8px;padding:8px;background:url(${u('mist.webp')}) center/cover">`+['none',...Object.keys(EL)].map((k)=>`<img style="height:${h}px" src="${u(`who-${k}.webp`)}">`).join('')+'</div>';await p.setViewportSize({width:1500,height:420});await p.setContent('<body style="margin:0">'+row(260)+row(90));await p.screenshot({path:process.env.LOOK});}
  await b.close();})();
