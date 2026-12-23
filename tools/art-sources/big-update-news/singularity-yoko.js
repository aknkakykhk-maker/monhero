const {P,img,T,G,band,shoot,A}=require('./lib.js');
const S1='モンヒロビート 新難易度';const dim=(g)=>`<i class="dim" style="background:${g}"></i>`;
const L='linear-gradient(90deg,#070a30e6,#070a3099 38%,#0000 62%)',B='linear-gradient(0deg,#070a30f2,#070a30a0 34%,#0000 62%)';
const bgW=(w,x,y,extra='')=>`<img src="${A}wide.png" style="position:absolute;width:${w}px;left:${x}px;top:${y}px;${extra}">`;
// 部品(中の絵)
const S0=0;const DK=(w,l,t)=>img('dk.webp',w,l,t);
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

const pg=[960,480,`${WP(1500,742,236,'')}<i style="position:absolute;left:675px;top:169px;width:134px;height:134px;border-radius:50%;background:radial-gradient(circle,#000 95%,#0000 100%)"></i><i class="dim" style="background:linear-gradient(90deg,#050308f2 2%,#050308b0 34%,#0000 58%)"></i>${T(S1,52,96,40,{c:'s'})}${BL(34,150,600,112)}${T('音が、世界を歪める。',44,300,56)}`];
shoot({singularity:pg}).then(()=>console.log('ok'));
