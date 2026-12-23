const {P,img,T,G,band,shoot,A}=require('./lib.js');
const dim=(g)=>`<i class="dim" style="background:${g}"></i>`;
const L='linear-gradient(90deg,#070a30e6,#070a3099 38%,#0000 62%)',B='linear-gradient(0deg,#070a30f2,#070a30a0 34%,#0000 62%)';
const bgW=(w,x,y,extra='')=>`<img src="${A}wide.png" style="position:absolute;width:${w}px;left:${x}px;top:${y}px;${extra}">`;
// 部品(中の絵)
const DK=(w,l,t)=>img('dk.webp',w,l,t);
const SG=(f,w,l,t)=>img(f,w,l,t)+dim('radial-gradient(circle at 60% 50%,#0000 40%,#1a0630aa)');
const HOME=(w,h)=>{const d=w*.60,n=w*.74;return `<div style="position:absolute;inset:0;clip-path:polygon(0 0,56% 0,46% 100%,0 100%)">${img('day.webp',d,-w*.01,-d*.40)}</div><div style="position:absolute;inset:0;clip-path:polygon(56% 0,100% 0,100% 100%,46% 100%)">${img('night.webp',n,w*.36,-n*.60)}</div>`};
const DYE=(w,h)=>{const s=w*.46;return `<div style="position:absolute;inset:0;clip-path:polygon(0 0,36% 0,30% 100%,0 100%)">${img('tg1.webp',s,-w*.06,-s*.37)}</div><div style="position:absolute;inset:0;clip-path:polygon(36% 0,70% 0,64% 100%,30% 100%)">${img('tg2.webp',s,w*.27,-s*.37)}</div><div style="position:absolute;inset:0;clip-path:polygon(70% 0,100% 0,100% 100%,64% 100%)">${img('fl.webp',s*1.02,w*.59,-s*.42)}</div>`};
const CELL=[['sorashido__happy',375,165,.42,'ソラシド'],['kyuko__happy',291,156,.40,'きゅうこ'],['erubin__happy',409,178,.43,'えるびん']];
// 助手3人: 1人ずつ別の斜めの枠へ。重ねない
const AID3=(x,y,cw,ch,sl,k)=>dim('linear-gradient(100deg,#16225f,#0c1240)')+CELL.map(([f,w,c,s,n],i)=>{const q=s*k,X=x+i*(cw+4);const pl=(b)=>`polygon(${sl+b}px ${b}px,${cw+sl-b}px ${b}px,${cw-b}px ${ch-b}px,${b}px ${ch-b}px)`;return `<div style="position:absolute;left:${X-sl/2}px;top:${y}px;width:${cw+sl}px;height:${ch}px"><div style="position:absolute;inset:0;clip-path:${pl(0)};background:linear-gradient(#ffe58a,#b87818)"></div><div style="position:absolute;inset:0;clip-path:${pl(2)};background:radial-gradient(circle at 50% 35%,${['#7fb2ff,#2348a8','#ffc3d4,#b8486f','#ffd79a,#a8561c'][i]})">${img(f+'.webp',w*q,(cw+sl)/2-c*q,3*k)}<i style="position:absolute;left:0;right:0;bottom:0;height:${22*k}px;background:#070a30d8"></i></div><b style="position:absolute;left:0;width:${cw+2}px;bottom:${3.5*k}px;text-align:center;font-weight:400;font-size:${14.5*k}px;line-height:1.1;color:#fff">${n}</b></div>`}).join('');
const AIDT=(x,y,s)=>T('モンヒロサクセス',x+s*.35,y,s*.72,{c:'s'})+T('育てる助手を<br>選ぼう',x+s*.2,y+s*.86,s,{st:'line-height:1.1'})+T('3人が仲間入り！',x-s*.15,y+s*3.12,s*.74,{c:'s'});
// 渦: 中心を (cx,cy) に置く
const WP=(w,cx,cy,g)=>dim('#050308')+img('warp.webp',w,cx-w/2,cy-w/2)+(g?dim(g):'');
let sid=0;
// 題字: ゲームの中の題字と同じ、金属の金のセリフ体。刃の一太刀で上下にずれる
const BL=(x,y,w,h)=>{const n=++sid,a=`x="${w/2}" y="${h*.80}" text-anchor="middle" font-family="C" font-weight="900" font-size="${h*.80}" textLength="${w*.95}" lengthAdjust="spacingAndGlyphs"`;const body=`<text ${a} fill="#000" stroke="#000" stroke-width="${h*.20}" stroke-linejoin="miter"/>`;const word=(e)=>`<text ${a} ${e}>SINGULARITY</text>`;const up=`M0 0H${w}V${h*.30}L0 ${h*.72}Z`,lo=`M0 ${h*.72}L${w} ${h*.30}V${h*1.1}H0Z`;
 return `<svg style="position:absolute;left:${x}px;top:${y}px;overflow:visible" width="${w}" height="${h}"><defs><linearGradient id="m${n}" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="#fffdf0"/><stop offset=".46" stop-color="#ffdf7e"/><stop offset=".53" stop-color="#b8780f"/><stop offset=".62" stop-color="#f0b638"/><stop offset=".84" stop-color="#fff2b0"/></linearGradient><clipPath id="u${n}"><path d="${up}"/></clipPath><clipPath id="l${n}"><path d="${lo}"/></clipPath></defs>
 ${word(`fill="#000" stroke="#000" stroke-linejoin="round" stroke-width="${h*.16}" style="filter:drop-shadow(0 0 ${h*.13}px #ffa818)"`)}${[['u',h*.022],['l',-h*.022]].map(([c,d])=>`<g transform="translate(${d} 0)"><g clip-path="url(#${c}${n})">${word(`fill="url(#m${n})" stroke="#2a1500" stroke-width="${h*.012}"`)}</g></g>`).join('')}</svg>`};
// 必殺技: 3つの技を、斜めの光の線で切って並べる(どれも本物の画面のコマ)
const YEL='sepia(1) saturate(4.5) hue-rotate(2deg) brightness(1.25)',YB='mix-blend-mode:screen;filter:'+YEL+';';
const EXA=(k)=>(f,iw,hx,hy,x,y,e='')=>img(f,iw*k,x-hx*iw*k/1024,y-hy*iw*k/1024,e);
const EXX=(w)=>[w/3*.60,w/3*1.56,w/3*2.52];
const HOT='filter:brightness(1.35) saturate(1.2) drop-shadow(0 0 5px #fff) drop-shadow(0 0 12px ';
const EX3=(w,h,sl,k)=>{const c=w/3,s=sl*.9+10,at=EXA(k),X=EXX(w),cell=(a,b,bg,body)=>`<div style="position:absolute;inset:0;clip-path:polygon(${a+s}px 0,${b+s}px 0,${b-s*.4}px 100%,${a-s*.4}px 100%);background:${bg}">${body}</div>`;
 const line=(x,g)=>`<svg style="position:absolute;inset:0;overflow:visible" width="${w}" height="${h}"><path d="M${x+s-3} -4L${x+s+4} -4L${x-s*.4+3} ${h+4}L${x-s*.4-4} ${h+4}Z" fill="#fffdf0" style="filter:drop-shadow(0 0 5px ${g}) drop-shadow(0 0 12px ${g})"/></svg>`;
 return cell(-60,c,'repeating-linear-gradient(103deg,#0000 0 16px,#ffcf3030 17px 22px,#0000 26px 40px),radial-gradient(circle at 55% 40%,#7a5504,#120c00 75%)',
   img('f-star.webp',340*k,X[0]-170*k,-104*k,YB)+at('m-tiger.webp',216,520,302,X[0],62*k,'filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 10px #ffd21e);'))
 +cell(c,c*2,'repeating-linear-gradient(103deg,#0000 0 14px,#ff9dbb33 15px 20px,#0000 24px 38px),radial-gradient(circle at 50% 40%,#d81f55,#3c0216 80%)',
   at('m-eiki.webp',236,506,186,X[1],52*k,'filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 10px #ff3b74);')+[[-112,-6,0],[40,2,100],[62,44,200],[-120,58,250]].map(([x,y,a])=>img('f-rpetal.webp',92*k,X[1]+x*k,y*k,`transform:rotate(${a}deg)`)).join(''))
 +cell(c*2,w+60,'radial-gradient(circle at 50% 42%,#3f8fe6,#0c2a86 50%,#040b30 90%)',
   img('f-swirl.webp',330*k,X[2]-165*k,-60*k,'opacity:.7;')+img('f-lotus.webp',290*k,X[2]-145*k,-62*k,'filter:saturate(1.45) contrast(1.15) drop-shadow(0 0 4px #fff) drop-shadow(0 0 12px #5fd0ff);')+at('m-floriel.webp',168,500,385,X[2],82*k,'filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 9px #0a4ad0);'))
 +line(c,'#ffd21e')+line(c*2,'#ff5fa8')};
// 枠の外まで走る光: 稲妻・斬撃・氷の花びら(枠より前に置く)
const EXO=(x0,y0,w,k)=>{const X=EXX(w).map(v=>v+x0);const b=(f,iw,x,y,rot,e=YB)=>img(f,iw*k,x,y0+y*k,`z-index:7;transform:rotate(${rot}deg);`+e);
 return b('f-vert.webp',74,X[0]-128*k,-26,30)+b('f-vert.webp',62,X[0]-92*k,38,64)+b('f-vert.webp',78,X[0]+52*k,-22,-34)+b('f-vert.webp',58,X[0]+70*k,34,-70)
 +b('f-rslash.webp',320,X[1]-160*k,-4,-12,'filter:brightness(1.5) saturate(1.1) drop-shadow(0 0 4px #fff) drop-shadow(0 0 12px #ff2d6a);')
 +b('f-rpetal.webp',70,X[1]+66*k,-34,60,'')};
// 染色: 元の色 → 染めた色を2組。どれも、公開後の染め方でゲームの染める関数が焼いた絵
const PAN=(w,h,iw,ty)=>{const G2='filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 3px #fff) drop-shadow(0 3px 4px #0008);',half=(l,a,b)=>`<div style="position:absolute;inset:0;clip-path:polygon(${l?'0 0,53% 0,47% 100%,0 100%':'53% 0,100% 0,100% 100%,47% 100%'})"><i class="dim" style="background:conic-gradient(from ${l?200:20}deg at ${l?27:77}% 55%,#ff2f6d,#ff9a1f,#ffe14a,#3ce08a,#29c4ff,#5a6bff,#c04dff,#ff2f6d)"></i><i class="dim" style="background:radial-gradient(circle at ${l?27:77}% 45%,#fffd 0,#fff6 14%,#0000 34%)"></i><i class="dim" style="background:repeating-conic-gradient(from 8deg at ${l?27:77}% 55%,#fff0 0 7deg,#ffffff55 8deg 9.5deg,#fff0 11deg 17deg)"></i></div>`;
 const f=(n,x,s,c)=>img('d-'+n+'.webp',iw*s,w*x-iw*s*c,ty-(s-1)*iw*.03,G2),ar=(x)=>`<svg style="position:absolute;left:${w*x-13}px;top:${h*.30}px;overflow:visible" width="26" height="26"><path d="M0 7H11V0L26 13L11 26V19H0Z" fill="#fff" stroke="#d3207a" stroke-width="3" paint-order="stroke" stroke-linejoin="round"/></svg>`;
 return half(1)+half(0)+f('Pandora-moto',.125,.94,.49)+f('Pandora-aka',.375,1.12,.49)+f('Undine-moto',.645,.94,.475)+f('Undine-sakura',.885,1.12,.475)+ar(.245)+ar(.762)+`<svg style="position:absolute;inset:0" width="${w}" height="${h}"><path d="M${w*.53-2} 0h5L${w*.47+2} ${h}h-5Z" fill="#fffdf0" style="filter:drop-shadow(0 0 5px #fff)"/></svg>`};
const S1='モンヒロビート 新難易度',HM='ホームは、昼から夜へ変わる',DY='髪も羽も服も、別の色に染まる';
const SGG='linear-gradient(105deg,#fffbe0,#ffc83a 18%,#5a3205 40%,#ffe28a 58%,#9a5c0c 78%,#fff6c0)';
const pages=(BAND)=>({
 'wide':[1200,600,(()=>`${bgW(960,-40,-18)}<i class="dim" style="background:linear-gradient(90deg,#0000 45%,#070a30cc 62%)"></i>
 ${G('モンヒロが、生まれ変わる。',592,11,45,{st:'z-index:8;'})}
 ${P(562,66,644,172,34,EX3(644,172,34,1)+dim('linear-gradient(0deg,#070a30e8,#070a3070 24%,#0000 42%)'),'',{z:4,b:6})}
 ${EXO(562,66,644,1)}${T('必殺技が、ここまで派手に。',596,190,34,{st:'z-index:8;'})}
 ${P(530,230,676,178,36,WP(570,522,89,'linear-gradient(90deg,#050308 4%,#050308c0 38%,#0000 62%)'),T(S1,58,16,23,{c:'s'})+BL(50,36,410,72)+T('音が、世界を歪める。',34,116,42),{z:5,b:7,gold:SGG})}
 ${P(-24,404,404,142,22,HOME(404,124)+dim(B),T(HM,42,86,26))}
 ${P(370,404,456,142,22,AID3(212,8,73,112,18,1),AIDT(28,9,27),{z:3})}
 ${P(816,404,410,142,22,PAN(398,128,258,-6)+dim('linear-gradient(0deg,#0a0630f0,#0a063090 24%,#0000 44%)'),T('世界に1体だけの、色になる。',20,88,26))}
 ${BAND(1200,528,72)}`)()],
 'square':[1024,1024,(()=>`${bgW(1230,-50,-18)}<i class="dim" style="background:linear-gradient(0deg,#070a30 38%,#070a3000 46%)"></i>
 ${G('モンヒロが、生まれ変わる。',30,536,48,{st:'z-index:8;'})}
 ${P(664,-10,430,646,58,WP(740,214,214,'linear-gradient(0deg,#050308 14%,#050308d8 34%,#0000 52%)'),T(S1,56,428,25,{c:'s'})+BL(36,450,302,66)+T('音が、',62,518,44)+T('世界を歪める。',40,568,42),{z:6,b:7,gold:SGG})}
 ${P(-26,602,606,186,34,EX3(606,186,34,1.04)+dim('linear-gradient(0deg,#070a30e8,#070a3070 24%,#0000 42%)'),'',{z:4,b:6})}
 ${EXO(-26,602,606,1.04)}${T('必殺技が、ここまで派手に。',18,738,36,{st:'z-index:8;'})}
 ${P(556,628,500,164,30,AID3(230,12,74,136,26,1.12),AIDT(32,16,30),{z:3})}
 ${P(-26,782,548,126,22,HOME(548,120)+dim(B),T(HM,44,80,36),{z:3})}
 ${P(504,782,550,126,22,PAN(528,126,262,-6)+dim('linear-gradient(0deg,#0a0630f0,#0a063090 24%,#0000 44%)'),T('世界に1体だけの、色になる。',34,85,32),{z:3})}
 ${BAND(1024,901,123)}`)()],
});
const blank=(w,y,h)=>`<div style="position:absolute;left:0;top:${y}px;width:${w}px;height:${h}px;background:linear-gradient(#0b1046,#070a30);border-top:3px solid #d9a441;z-index:9"></div>`;
const a=pages(band),b=pages(blank);shoot({wide:a.wide,square:a.square,'wide-moji-nashi':b.wide,'square-moji-nashi':b.square}).then(()=>console.log('ok'));
