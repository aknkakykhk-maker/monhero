const {P,img,T,G,band,shoot,A}=require('./lib.js');
const dim=(g)=>`<i class="dim" style="background:${g}"></i>`;
const L='linear-gradient(90deg,#070a30e6,#070a3099 38%,#0000 62%)',B='linear-gradient(0deg,#070a30f2,#070a30a0 34%,#0000 62%)';
const bgW=(w,x,y,extra='')=>`<img src="${A}wide.png" style="position:absolute;width:${w}px;left:${x}px;top:${y}px;${extra}">`;
// 部品(中の絵)
const DK=(w,l,t)=>img('dk.png',w,l,t);
const SG=(f,w,l,t)=>img(f,w,l,t)+dim('radial-gradient(circle at 60% 50%,#0000 40%,#1a0630aa)');
const HOME=(w,h)=>{const d=w*.60,n=w*.74;return `<div style="position:absolute;inset:0;clip-path:polygon(0 0,56% 0,46% 100%,0 100%)">${img('day.png',d,-w*.01,-d*.40)}</div><div style="position:absolute;inset:0;clip-path:polygon(56% 0,100% 0,100% 100%,46% 100%)">${img('night.png',n,w*.36,-n*.60)}</div>`};
const DYE=(w,h)=>{const s=w*.46;return `<div style="position:absolute;inset:0;clip-path:polygon(0 0,36% 0,30% 100%,0 100%)">${img('tg1.png',s,-w*.06,-s*.37)}</div><div style="position:absolute;inset:0;clip-path:polygon(36% 0,70% 0,64% 100%,30% 100%)">${img('tg2.png',s,w*.27,-s*.37)}</div><div style="position:absolute;inset:0;clip-path:polygon(70% 0,100% 0,100% 100%,64% 100%)">${img('fl.png',s*1.02,w*.59,-s*.42)}</div>`};
const AID=(xs,s)=>dim('radial-gradient(circle at 60% 30%,#5a86e6,#1c2c78 72%)')+img('erubin.png',315*s,xs[2],6*s)+img('sorashido.png',276*s,xs[0],9*s)+img('kyuko.png',186*s,xs[1],6*s);
const AIDT=(x,y,s)=>T('モンヒロサクセス',x+s*.35,y,s*.72,{c:'s'})+T('育てる助手を<br>選ぼう',x+s*.2,y+s*.86,s,{st:'line-height:1.1'})+T('3人が仲間入り！',x-s*.15,y+s*3.12,s*.74,{c:'s'});
const SGw=(w,h,iw)=>dim('linear-gradient(90deg,#1c1206,#5a3d10)')+img('sgG.png',iw,w-iw,-iw*.80,'-webkit-mask-image:linear-gradient(90deg,#0000,#000 34%);')+dim('linear-gradient(90deg,#0d0820f2,#0d0820b0 34%,#0000 62%)');
const SGt=(iw,l,tp)=>img('sgG.png',iw,l,tp)+dim('linear-gradient(0deg,#0d0820 21%,#0d0820d0 31%,#0000 48%)');
const S1='モンヒロビート 新難易度',HM='ホームは、昼から夜へ変わる',DY='髪も羽も服も、別の色に染まる';
const pages={
 'wide-kou':[1200,600,(()=>`${bgW(960,-40,-18)}<i class="dim" style="background:linear-gradient(90deg,#0000 45%,#070a30cc 62%)"></i>
 ${G('モンヒロが、生まれ変わる。',592,13,45)}
 ${P(566,72,640,172,34,DK(660,-6,-44)+dim('linear-gradient(0deg,#070a30e0,#0000 52%)'),T('必殺技が、ここまで派手に。',34,118,40),{z:4,b:6})}
 ${P(540,234,666,168,34,SGw(666,168,400),T(S1,56,20,24,{c:'s'})+G('SINGULARITY',52,49,50)+T('道が、襲ってくる。',34,112,38),{z:5,b:6})}
 ${P(-24,396,404,150,22,HOME(404,132)+dim(B),T(HM,42,94,26))}
 ${P(370,396,456,150,22,AID([236,196,284],.68)+dim('linear-gradient(90deg,#070a30f0,#070a3088 45%,#0000 60%)'),AIDT(30,12,29),{z:3})}
 ${P(816,396,410,150,22,DYE(400,132)+dim(B),T(DY,28,94,24))}
 ${band(1200,528,72)}`)()],
 'wide-otsu':[1200,600,(()=>`${bgW(860,-46,-14)}<i class="dim" style="background:linear-gradient(90deg,#0000 38%,#070a30cc 56%),linear-gradient(0deg,#070a30 20%,#070a3000 40%)"></i>
 ${G('モンヒロが、',30,398,56)}${G('生まれ変わる。',62,460,56)}
 ${P(856,-8,380,544,60,SGt(400,6,-160),T(S1,42,384,24,{c:'s'})+G('SINGULARITY',36,415,38)+T('道が、襲ってくる。',24,467,34),{z:6,b:6})}
 ${P(478,-8,424,206,40,DK(452,-8,-18)+dim('linear-gradient(0deg,#070a30ec,#0000 60%)'),T('必殺技が、',62,104,38)+T('ここまで派手に。',46,148,43),{z:5,b:6})}
 ${P(494,192,392,124,24,AID([200,164,240],.57)+dim('linear-gradient(90deg,#070a30f0,#070a3088 44%,#0000 58%)'),AIDT(26,8,26),{z:4,b:4})}
 ${P(474,310,392,112,24,HOME(392,112)+dim(B),T(HM,28,72,27),{z:3,b:4})}
 ${P(454,416,392,120,24,DYE(392,112)+dim(B),T(DY,28,72,25),{z:2,b:4})}
 ${band(1200,528,72)}`)()],
 'square-kou':[1024,1024,(()=>`${bgW(1360,-4,-24)}<i class="dim" style="background:linear-gradient(0deg,#070a30 38%,#070a3000 46%)"></i>
 ${G('モンヒロが、生まれ変わる。',196,574,50)}
 ${P(-26,636,564,152,30,DK(586,-14,-42)+dim('linear-gradient(0deg,#070a30ea,#0000 56%)'),T('必殺技が、ここまで派手に。',40,102,37),{z:4,b:6})}
 ${P(500,636,560,152,30,SGw(530,152,340),T(S1,46,14,25,{c:'s'})+G('SINGULARITY',42,43,48)+T('道が、襲ってくる。',26,102,37),{z:5,b:6})}
 ${P(-26,782,356,126,22,HOME(356,126)+dim(B),T('ホームは、昼から<br>夜へ変わる',44,50,29,{st:'line-height:1.12'}),{z:3})}
 ${P(312,782,400,126,22,AID([206,170,248],.58)+dim('linear-gradient(90deg,#070a30f0,#070a3088 44%,#0000 58%)'),AIDT(24,8,27),{z:3})}
 ${P(694,782,360,126,22,DYE(340,126)+dim(B),T('髪も羽も服も、<br>別の色に染まる',28,50,29,{st:'line-height:1.12'}),{z:3})}
 ${band(1024,901,123)}`)()],
 'square-otsu':[1024,1024,(()=>`${bgW(1230,-50,-18)}<i class="dim" style="background:linear-gradient(0deg,#070a30 38%,#070a3000 46%)"></i>
 ${G('モンヒロが、生まれ変わる。',30,536,48)}
 ${P(676,-10,400,642,56,SGt(470,-30,-210),T(S1,46,470,25,{c:'s'})+G('SINGULARITY',44,502,41)+T('道が、襲ってくる。',30,562,35),{z:6,b:6})}
 ${P(-26,602,606,186,34,DK(640,-20,-44)+dim('linear-gradient(0deg,#070a30ea,#0000 54%)'),T('必殺技が、ここまで派手に。',40,132,42),{z:4,b:6})}
 ${P(556,624,500,168,30,AID([254,206,306],.78)+dim('linear-gradient(90deg,#070a30f0,#070a3088 44%,#0000 58%)'),AIDT(34,14,36),{z:3})}
 ${P(-26,782,548,126,22,HOME(548,120)+dim(B),T(HM,44,78,38),{z:3})}
 ${P(504,782,550,126,22,DYE(530,120)+dim(B),T(DY,28,79,35),{z:3})}
 ${band(1024,901,123)}`)()],
};
shoot(pages).then(()=>console.log('ok'));
