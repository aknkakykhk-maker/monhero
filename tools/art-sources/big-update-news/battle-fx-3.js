// お知らせ「技の演出を強化」の絵: 予告の必殺技の枠と同じ3つ(ライガーの稲妻・エイキの斬撃と桜吹雪・フロリエルの氷の大輪)を、枠いっぱいに大きく。字なし
// 使い方: coming-soon/src の make.js と同じ用意(R.ttf・C.ttf は a/ に)をして、このファイルを src に置いて node battle-fx-3.js
const {img,shoot}=require('./lib.js');
const W=960,H=480,S=46; // S: 境目の線の傾き
const YB='mix-blend-mode:screen;filter:sepia(1) saturate(4.5) hue-rotate(2deg) brightness(1.25);';
const at=(f,w,hx,hy,x,y,e='')=>img(f,w,x-hx*w/1024,y-hy*w/1024,e);
const B=[-80,330,628,W+80],X=[196,480,776]; // 境目と、3体の真ん中。小さい札で左右が1割ずつ切れても3体が見える所に置く
const cell=(i,bg,body)=>`<div style="position:absolute;inset:0;clip-path:polygon(${B[i]+S/2}px 0,${B[i+1]+S/2}px 0,${B[i+1]-S/2}px 100%,${B[i]-S/2}px 100%);background:${bg}">${body}</div>`;
const line=(x,g)=>`<svg style="position:absolute;inset:0;overflow:visible" width="${W}" height="${H}"><path d="M${x+S/2-5} -6L${x+S/2+7} -6L${x-S/2+5} ${H+6}L${x-S/2-7} ${H+6}Z" fill="#fffdf0" style="filter:drop-shadow(0 0 8px ${g}) drop-shadow(0 0 22px ${g})"/></svg>`;
const f=(n,w,x,y,rot,e)=>img(n,w,x,y,`transform:rotate(${rot}deg);`+e);
const petal='filter:drop-shadow(0 0 6px #ff7aa8);';
const page=cell(0,'repeating-linear-gradient(103deg,#0000 0 30px,#ffcf3030 32px 42px,#0000 50px 78px),radial-gradient(circle at 55% 40%,#8a6206,#120c00 78%)',
  img('f-star.webp',760,X[0]-380,-190,YB)+at('m-tiger.webp',470,520,302,X[0]+4,190,'filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 20px #ffd21e);'))
+cell(1,'repeating-linear-gradient(103deg,#0000 0 26px,#ff9dbb33 28px 38px,#0000 46px 72px),radial-gradient(circle at 50% 40%,#e0265e,#3c0216 82%)',
  at('m-eiki.webp',520,506,186,X[1],130,'filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 20px #ff3b74);'))
+cell(2,'radial-gradient(circle at 50% 42%,#3f8fe6,#0c2a86 52%,#040b30 92%)',
  img('f-swirl.webp',760,X[2]-380,-150,'opacity:.75;')+img('f-lotus.webp',620,X[2]-305,-105,'filter:saturate(1.6) contrast(1.3) brightness(1.1) drop-shadow(0 0 6px #fff) drop-shadow(0 0 24px #5fd0ff);')+at('m-floriel.webp',450,500,385,X[2]+8,215,'filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 18px #0a4ad0);'))
+line(B[1],'#ffd21e')+line(B[2],'#ff5fa8')
// 稲妻は枠のふちから体を囲み、斬撃と花びらは境目をこえて走る
+f('f-vert.webp',250,X[0]-250,-70,24,YB)+f('f-vert.webp',150,X[0]-210,190,52,YB)+f('f-vert.webp',240,X[0]+40,-70,-30,YB)+f('f-vert.webp',150,X[0]+70,220,-58,YB)
+f('f-rslash.webp',540,X[1]-290,170,-10,'filter:brightness(1.5) saturate(1.1) drop-shadow(0 0 8px #fff) drop-shadow(0 0 26px #ff2d6a);')
+[[-150,20,0,130],[70,-20,60,120],[120,330,200,120],[-160,330,250,140],[60,370,120,100],[-60,-20,310,90]].map(([x,y,a,w])=>f('f-rpetal.webp',w,X[1]+x-w/2+10,y,a,petal)).join('');
shoot({'battle-fx-3':[W,H,page]}).then(()=>console.log('ok'));
