module.exports=async(p,z,OUT)=>{const land=z==='y844',s320=z==='t320';
const draw=(o)=>p.evaluate(async([o,land,s320])=>{document.querySelectorAll('.mockT').forEach(e=>e.remove());
const W=innerWidth,fold=document.querySelector('.mh-home-assistant-fold').getBoundingClientRect(),band=document.querySelector('.mh-home-band').getBoundingClientRect();
const mis=[...document.querySelectorAll('.mh-home-dock button')].find(b=>/ミッション/.test(b.textContent)).getBoundingClientRect();
document.querySelector('.mh-home-assistant-fold').style.visibility=o.win?'hidden':'';const mk=document.querySelector('.mh-home-assistant-show-mark');if(mk)mk.style.display='none';
const css=document.createElement('style');css.className='mockT';css.textContent=`
.mt{position:fixed;z-index:60;font-family:inherit;color:#fff6ec;--rf-st:${getComputedStyle(document.documentElement).getPropertyValue('--rf-st')||'none'}}
.mt.pl{border:3px solid #0000;border-radius:14px;background:${rfStone(o.win?'#51405c':'#3f6458',120,40)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 -1px #2c1c0c,0 9px 12px #0008}
.mt .art{position:absolute;overflow:hidden;pointer-events:none}.mt .art img{position:absolute;max-width:none;filter:drop-shadow(0 0 1px #1a0f14) drop-shadow(0 2px 3px #0007)}
.mt .nm{position:absolute;top:-13px;padding:1px 12px 2px;border-radius:7px;font-size:12px;font-weight:900;line-height:18px;color:#fff;text-shadow:0 1px 2px #0009;box-shadow:0 0 0 1.5px #f4d27c,0 0 0 3px #1a120c}
.mt .tx{font-weight:900;font-size:14px;line-height:1.45;text-shadow:0 1px 2px #000a;word-break:auto-phrase}
.mt .nx{position:absolute;right:12px;bottom:3px;font-size:11px;font-weight:900;color:#ffe08a}
.mt .x{position:absolute;right:-7px;top:-11px;width:26px;height:26px;border-radius:50%;border:2px solid #0000;background:${rfStone('#7a4a5e')};display:grid;place-items:center;font-size:12px;font-weight:900;box-shadow:0 0 0 1.5px #0a0d0c}
.mt .fc{border-radius:50%;overflow:hidden;border:2px solid #fff;box-shadow:0 0 0 1.5px #0a0d0c;background:#222}`;document.head.appendChild(css);
const A=id=>assistantById(id);
const art=async(id,ex,w,h,F,flip,top,fade)=>{const src=assistantFullImage(A(id),ex),box=await assistantLifeStandBox(src),r=assistantLifeStandRule({face:assistantLifeStandFace(id,src),box,F,topY:Math.round(F*(top||.55)),cx:w/2});return `<span class="art" style="width:${w}px;height:${h}px;${fade?`-webkit-mask-image:linear-gradient(${fade},#0000,#000 20%)`:''}"><img src="${src}" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;${flip?'transform:scaleX(-1)':''}"></span>`};
const add=(h,st,c)=>{const d=document.createElement('div');d.className='mt mockT '+c;d.style.cssText=st;d.innerHTML=h;document.body.appendChild(d);return d};
if(o.mark){const two=async(w,h,F)=>(await art('kiki','normal',w,h,F)).replace('style="','style="left:0;bottom:0;')+(await art('mua','normal',w,h,F)).replace('style="',`style="right:0;bottom:0;`);
 const bub='<svg viewBox="0 0 30 24" style="position:absolute;width:30px;height:24px;%P" ><path d="M4 1h22a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H17l-5 6v-6H4a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z" fill="#fff" stroke="#3a2414" stroke-width="1.6"/><g fill="#c0376b"><circle cx="9" cy="9" r="2"/><circle cx="15" cy="9" r="2"/><circle cx="21" cy="9" r="2"/></g></svg>';
 if(o.mark==='A')add(await two(46,52,11.5)+bub.replace('%P','right:-24px;top:-9px'),`left:${fold.right+12}px;top:${fold.top+4}px;width:92px;height:44px`,'pl');
 else add(await two(40,56,11)+bub.replace('%P','left:14px;top:-19px')+'<span style="position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:12px;font-weight:900;line-height:16px;background:#0f1d19d9;border-radius:0 0 10px 10px">会話</span>',`left:${mis.right-mis.width}px;top:${mis.top-(land?70:72)}px;width:${mis.width}px;height:${land?58:62}px`,'pl')}
if(o.win){const peer=o.win==='peer',x0=8,w=land?394:W-16,top=land?band.bottom+14:s320?band.bottom+20:band.bottom+58,h=land?74:s320?66:78,aw=s320?82:104,ah=h+(land?14:s320?20:50),F=s320?14:land?14.5:20;
 const tx=peer?'ねぇひめちん、最初に会ったころ覚えてる？':'おかえりっ♪ 今日はどこから遊ぶ？ みゅあはね、ビートがいいなっ';const id='mua',c=A(id).accent;
 const L=(await art(id,peer?'happy':'normal',aw,ah,F,false,1.45,'270deg')).replace('style="','style="left:0;bottom:0;border-radius:0 0 0 10px;'),R=peer?(await art('kiki','normal',Math.round(aw*.72),ah-8,F*.8,true,1.6,'90deg')).replace('style="','style="right:0;bottom:0;filter:brightness(.62);border-radius:0 0 10px 0;'):'';
 add(L+R+`<span class="nm" style="left:${aw+2}px;background:${c}">みゅあ</span><div class="tx" style="position:absolute;left:${aw+6}px;right:${peer?Math.round(aw*.72)+4:16}px;top:${s320?11:12}px;${s320?'font-size:13px;line-height:1.35':''}">${tx}</div><span class="nx" style="${peer?`right:${Math.round(aw*.72)+6}px`:''}">▼</span><span class="x">✕</span>`,`left:${x0}px;top:${top}px;width:${w}px;height:${h}px`,'pl')}
},[o,land,s320]);
for(const[n,o]of[['A',{mark:'A'}],['B',{mark:'B'}],['win',{win:'peer'}],['bub',{win:'solo'}]]){await draw(o);await p.waitForTimeout(700);await p.screenshot({path:`${OUT}/${z}-${n}.png`})}
if(z==='t390'){await p.evaluate(()=>{document.querySelectorAll('.mockT').forEach(e=>e.remove());document.querySelector('.mh-home-assistant-fold').style.visibility='';HOME_ASSISTANT_COMMENT_STORE.setOn(true)});await p.waitForTimeout(900);await p.screenshot({path:`${OUT}/${z}-bubmae.png`})}};
