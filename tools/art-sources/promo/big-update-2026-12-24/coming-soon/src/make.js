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
const EX3=(w,h,sl,k)=>{const c=w/3,s=sl*.9+10,cell=(a,b,bg,body)=>`<div style="position:absolute;inset:0;clip-path:polygon(${a+s}px 0,${b+s}px 0,${b-s*.4}px 100%,${a-s*.4}px 100%);background:${bg}">${body}</div>`;
 const at=(f,iw,hx,hy,x,y,e='')=>img(f,iw*k,x-hx*iw*k/1024,y-hy*iw*k/1024,e);
 const line=(x,g)=>`<svg style="position:absolute;inset:0;overflow:visible" width="${w}" height="${h}"><path d="M${x+s-3} -4L${x+s+4} -4L${x-s*.4+3} ${h+4}L${x-s*.4-4} ${h+4}Z" fill="#fffdf0" style="filter:drop-shadow(0 0 5px ${g}) drop-shadow(0 0 12px ${g})"/></svg>`;
 const X=[c*.56,c*1.54,c*2.52];
 return cell(-60,c,'repeating-linear-gradient(103deg,#0000 0 16px,#ffcf3033 17px 22px,#0000 26px 40px),radial-gradient(circle at 60% 40%,#a87a08,#1c1400 75%)',
   img('f-star.webp',330*k,X[0]-165*k,-88*k,YB)+img('f-cross.webp',300*k,X[0]-150*k,-60*k,YB)+at('m-tiger.webp',300,497,302,X[0],74*k,'filter:drop-shadow(0 0 5px #fff3a0) drop-shadow(0 0 14px #ffc400);')+img('f-vert.webp',80*k,X[0]+56*k,-12*k,YB)+img('f-vert.webp',70*k,X[0]-104*k,20*k,'transform:rotate(14deg);'+YB))
 +cell(c,c*2,'repeating-linear-gradient(103deg,#0000 0 14px,#ff9dbb44 15px 20px,#0000 24px 38px),radial-gradient(circle at 50% 40%,#ff3b74,#6a0626 80%)',
   img('f-rslash.webp',300*k,X[1]-150*k,-6*k,'transform:rotate(-18deg);opacity:.9;')+at('m-eiki.webp',330,506,186,X[1],42*k,'filter:drop-shadow(0 0 4px #fff) drop-shadow(0 0 12px #ff3b74);')+img('f-rslash.webp',250*k,X[1]-128*k,52*k,'transform:rotate(-8deg);filter:brightness(1.25) drop-shadow(0 0 6px #ff6a94);')+img('f-rpetal.webp',105*k,X[1]-104*k,0)+img('f-rpetal.webp',90*k,X[1]+34*k,18*k,'transform:rotate(120deg);'))
 +cell(c*2,w+60,'radial-gradient(circle at 50% 45%,#8fdcff,#1c4fb8 45%,#071246 90%)',
   img('f-swirl.webp',300*k,X[2]-150*k,-40*k,'opacity:.8;')+img('f-lotus.webp',262*k,X[2]-131*k,-52*k,'filter:drop-shadow(0 0 10px #aef) contrast(1.15) saturate(1.2);')+at('m-floriel.webp',262,500,385,X[2],88*k,'filter:drop-shadow(0 0 4px #fff) drop-shadow(0 0 12px #5fd0ff);')+img('f-ppetal.webp',80*k,X[2]+36*k,6*k))
 +line(c,'#ffd21e')+line(c*2,'#ff5fa8')};
// 染色: 同じパンドラを、公開後の染め方で5色に
const PAN=(w,h,iw,ty)=>{const cs=[['green',.10,8],['pink',.30,3],['gold',.90,8],['blue',.70,3],['red',.50,0]];return dim('conic-gradient(from 200deg at 50% 60%,#ff2f6d,#ff9a1f,#ffe14a,#3ce08a,#29c4ff,#5a6bff,#c04dff,#ff2f6d)')+dim('radial-gradient(circle at 50% 45%,#fffc 0,#fff5 22%,#0000 52%)')+dim('repeating-conic-gradient(from 8deg at 50% 60%,#fff0 0 7deg,#ffffff55 8deg 9.5deg,#fff0 11deg 17deg)')+cs.map(([k,x,d])=>img('pan-'+k+'.webp',iw*(k==='red'?1.14:1),w*x-iw*(k==='red'?1.14:1)*.49,ty+d,'filter:drop-shadow(0 0 1.5px #fff) drop-shadow(0 0 3px #fff) drop-shadow(0 3px 4px #0008);')).join('')};
const S1='モンヒロビート 新難易度',HM='ホームは、昼から夜へ変わる',DY='髪も羽も服も、別の色に染まる';
const SGG='linear-gradient(105deg,#fffbe0,#ffc83a 18%,#5a3205 40%,#ffe28a 58%,#9a5c0c 78%,#fff6c0)';
const pages=(BAND)=>({
 'wide':[1200,600,(()=>`${bgW(960,-40,-18)}<i class="dim" style="background:linear-gradient(90deg,#0000 45%,#070a30cc 62%)"></i>
 ${G('モンヒロが、生まれ変わる。',592,11,45)}
 ${P(562,66,644,172,34,EX3(644,172,34,1)+dim('linear-gradient(0deg,#070a30e8,#070a3070 24%,#0000 42%)'),T('必殺技が、ここまで派手に。',30,127,36),{z:4,b:6})}
 ${img('f-vert.webp',70,552,52,'z-index:7;transform:rotate(24deg);'+YB)}
 ${P(530,230,676,178,36,WP(570,522,89,'linear-gradient(90deg,#050308 4%,#050308c0 38%,#0000 62%)'),T(S1,58,16,23,{c:'s'})+BL(50,36,410,72)+T('音が、世界を歪める。',34,116,42),{z:5,b:7,gold:SGG})}
 ${P(-24,404,404,142,22,HOME(404,124)+dim(B),T(HM,42,86,26))}
 ${P(370,404,456,142,22,AID3(212,8,73,112,18,1),AIDT(28,9,27),{z:3})}
 ${P(816,404,410,142,22,PAN(398,128,258,-6)+dim('linear-gradient(0deg,#0a0630f0,#0a063090 24%,#0000 44%)'),T('世界に1体だけの、色になる。',20,88,26))}
 ${BAND(1200,528,72)}`)()],
 'square':[1024,1024,(()=>`${bgW(1230,-50,-18)}<i class="dim" style="background:linear-gradient(0deg,#070a30 38%,#070a3000 46%)"></i>
 ${G('モンヒロが、生まれ変わる。',30,536,48)}
 ${P(664,-10,430,646,58,WP(740,214,214,'linear-gradient(0deg,#050308 14%,#050308d8 34%,#0000 52%)'),T(S1,56,428,25,{c:'s'})+BL(36,450,302,66)+T('音が、',62,518,44)+T('世界を歪める。',40,568,42),{z:6,b:7,gold:SGG})}
 ${P(-26,602,606,186,34,EX3(606,186,34,1.04)+dim('linear-gradient(0deg,#070a30e8,#070a3070 24%,#0000 42%)'),T('必殺技が、ここまで派手に。',42,138,38),{z:4,b:6})}
 ${img('f-vert.webp',72,-8,582,'z-index:7;transform:rotate(24deg);'+YB)}
 ${P(556,628,500,164,30,AID3(230,12,74,136,26,1.12),AIDT(32,16,30),{z:3})}
 ${P(-26,782,548,126,22,HOME(548,120)+dim(B),T(HM,44,80,36),{z:3})}
 ${P(504,782,550,126,22,PAN(528,126,262,-6)+dim('linear-gradient(0deg,#0a0630f0,#0a063090 24%,#0000 44%)'),T('世界に1体だけの、色になる。',34,85,32),{z:3})}
 ${BAND(1024,901,123)}`)()],
});
const blank=(w,y,h)=>`<div style="position:absolute;left:0;top:${y}px;width:${w}px;height:${h}px;background:linear-gradient(#0b1046,#070a30);border-top:3px solid #d9a441;z-index:9"></div>`;
const a=pages(band),b=pages(blank);shoot({wide:a.wide,square:a.square,'wide-moji-nashi':b.wide,'square-moji-nashi':b.square}).then(()=>console.log('ok'));
