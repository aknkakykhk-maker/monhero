const css=`
/* 共通: クエストの札(ソロライブと同じ形) */
[data-mihon] .mq-pic{position:relative;display:block;overflow:hidden;background-size:cover}
[data-mihon] .mq-pic img{position:absolute;max-width:none}
[data-mihon] .mq-tag{display:inline-block;padding:1px 8px;border:1px solid #3a2814;border-radius:4px;background:#8c2f1f;color:#fff3d6;font-size:11px;font-weight:900;line-height:1.5;white-space:nowrap}
[data-mihon] [data-mode-v2-dock]{margin-top:0!important}
[data-mihon=a] [data-rhythm-mode-hub],[data-mihon=c] [data-rhythm-mode-hub]{all:unset;box-sizing:border-box;position:relative;display:flex;flex-direction:column;min-width:0;overflow:hidden;border:2px solid #d8bd7a;border-radius:14px;background:#ecd9a8;box-shadow:0 4px 0 #7d6a42;cursor:pointer}
.mq-strip{display:flex;align-items:center;gap:8px;padding:0 12px;height:50px;flex:0 0 50px;color:#241a35}
.mq-strip b{display:block;font-size:20px;font-weight:900;line-height:1.2;white-space:nowrap}.mq-strip small{display:block;font-size:11px;font-weight:700;line-height:1.35;color:#5a4a34;white-space:nowrap}
.mq-strip .ar{margin-left:auto;font-size:24px;font-weight:700;line-height:1}
/* 案A 縦 */
[data-mihon=a] [data-rhythm-mode-hub] .mq-pic{flex:1 1 auto}
@media (orientation:portrait){
[data-mihon=a] [data-mode-v2-grid]{gap:8px!important}
[data-mihon=a] [data-rhythm-mode-hub]{height:174px;margin-bottom:4px}
[data-mihon=a] [data-rhythm-mode-solo]{height:174px!important;min-height:0!important}
[data-mihon=b] [data-rhythm-mode-solo]{height:266px!important;min-height:0!important}
[data-mihon=c] [data-rhythm-mode-solo]{height:252px!important;min-height:0!important}
[data-mihon=a] [data-rhythm-mode-solo] .mhbr-entry-line,[data-mihon=b] [data-rhythm-mode-solo] .mhbr-entry-line,[data-mihon=c] [data-rhythm-mode-solo] .mhbr-entry-line{height:50px!important;min-height:0!important;flex:0 0 50px!important;padding-top:0!important;padding-bottom:0!important}
[data-mihon=a] [data-rhythm-mode-solo] .mhbr-stage{height:120px!important}[data-mihon=b] [data-rhythm-mode-solo] .mhbr-stage{height:212px!important}[data-mihon=c] [data-rhythm-mode-solo] .mhbr-stage{height:198px!important}
[data-mihon] [data-mode-v2-solo-stage]{height:auto!important;min-height:0!important}
[data-mihon] [data-mode-v2-hero-foot]{margin-top:6px!important}
[data-mihon=c] [data-rhythm-mode-hub]{flex-direction:row;height:88px;margin-bottom:4px}
[data-mihon=c] .mq-pic{width:56%}
[data-mihon=c] .mq-strip{height:auto;flex:1 1 0;padding:0 8px 0 10px;gap:4px}
}
[data-mihon=c] .mq-strip b{font-size:16px}[data-mihon=c] .mq-tag{margin-bottom:2px}
/* 案B 金ぶちの石で1段 */
[data-mihon=b] [data-mode-v2-grid]>[data-rhythm-mode-hub]{display:none!important}
[data-mihon] .mq-row{position:relative;width:100%;height:72px}
[data-mihon] .mq-row .kids{position:absolute;right:8px;top:0;bottom:5px;width:46%;pointer-events:none}
[data-mihon] .mq-row .kids img{position:absolute;bottom:0;max-width:none}
[data-mihon] .mq-row .mq-tag{position:absolute;left:138px;top:-10px;z-index:3;border-color:#e2b95c}
@media (orientation:portrait){[data-mihon=b] [data-mode-v2-solo-stage]{margin-bottom:2px}}
/* 横 */
@media (orientation:landscape){
[data-mihon] [data-mode-v2-group] h2{display:none!important}
[data-mihon] [data-mode-v2-group]{margin:0!important;align-self:start!important}
[data-mihon] [data-rhythm-mode-solo] .mhbr-stage{height:auto!important;flex:1 1 0!important;min-height:0!important;aspect-ratio:auto!important}
[data-mihon] [data-rhythm-mode-solo]{display:flex!important;flex-direction:column!important;min-height:0!important}
[data-mihon] [data-rhythm-mode-solo] .mhbr-entry-line{height:46px!important;min-height:0!important;flex:0 0 46px!important;padding-top:0!important;padding-bottom:0!important}
[data-mihon] [data-mode-v2-solo-stage]{height:auto!important;min-height:0!important}
[data-mihon] [data-mode-v2-hero-foot]{margin-top:7px!important}
[data-mihon=a] [data-mode-v2-board]{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 186px!important;grid-template-rows:auto auto!important;grid-template-areas:"hub solo multi" "hub solo challenge" "dock dock dock"!important;gap:8px 10px!important;align-content:start!important}
[data-mihon=a] [data-mode-v2-group]{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:8px!important}
[data-mihon=a] [data-mode-v2-group] button{height:57px!important;min-height:0!important}
[data-mihon=a] [data-rhythm-mode-hub]{height:252px}
[data-mihon=a] [data-rhythm-mode-solo]{height:196px!important}
[data-mihon=b] [data-mode-v2-board]{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)!important;grid-template-rows:auto auto 1fr!important;grid-template-areas:"solo hub" "solo multi" "solo challenge" "dock dock"!important;gap:14px 12px!important;align-content:start!important}
[data-mihon=b] .mq-row{grid-area:hub}
[data-mihon=b] [data-rhythm-mode-solo]{height:196px!important}
[data-mihon=c] [data-mode-v2-board]{grid-template-areas:"hub hub" "solo multi" "solo challenge" "dock dock"!important;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)!important;grid-template-rows:auto auto 1fr!important;gap:12px!important;align-content:start!important}
[data-mihon=c] [data-rhythm-mode-hub]{flex-direction:row;height:70px}
[data-mihon=c] .mq-pic{flex:1 1 auto}
[data-mihon=c] .mq-strip{height:auto;flex:0 0 260px}
[data-mihon=c] [data-rhythm-mode-solo]{height:118px!important}
}
@media (orientation:landscape){[data-mihon=a] [data-rhythm-mode-hub]{grid-area:hub!important}[data-mihon=a] [data-mode-v2-solo-stage]{grid-area:solo!important}[data-mihon=a] [data-mode-v2-group=multi]{grid-area:multi!important}[data-mihon=a] [data-mode-v2-group=solo-side]{grid-area:challenge!important}
[data-mihon=c] .mhbr-stage{min-height:0!important}[data-mihon=c] [data-rhythm-mode-solo]{height:122px!important}[data-mihon=c] [data-mode-v2-board]{gap:10px 12px!important}[data-mihon=c] [data-rhythm-mode-hub]{height:62px}}
[data-mihon=b] .mq-row{display:block;margin:0}
[data-mihon=b] .mq-row .mhms-ico::before,[data-mihon=b] .mq-row .mhms-ico::after{display:none!important}
@media (orientation:landscape){[data-mihon=a] [data-rhythm-mode-assistant-toggles],[data-mihon=c] [data-rhythm-mode-assistant-toggles]{position:absolute!important;right:8px;top:60px;z-index:5}[data-mihon=c] [data-rhythm-mode-assistant-toggles]{top:38px}[data-mihon=a] [data-mode-v2-hero-foot],[data-mihon=c] [data-mode-v2-hero-foot]{display:block!important;position:static!important}[data-mihon=a] [data-rhythm-mode-assistant-line],[data-mihon=c] [data-rhythm-mode-assistant-line]{width:auto!important;max-width:none!important}}
[data-mode-v2-body]{scrollbar-width:none}
@media (orientation:landscape){[data-mihon] [data-mode-v2-board]>:not([data-mode-v2-grid]){grid-area:dock!important}
[data-mihon] [data-mode-v2-board]{padding-top:10px!important}
[data-mihon] [data-rhythm-mode-hub]{grid-area:hub!important}[data-mihon] [data-mode-v2-solo-stage]{grid-area:solo!important;position:relative}[data-mihon] [data-mode-v2-group=multi]{grid-area:multi!important}[data-mihon] [data-mode-v2-group=solo-side]{grid-area:challenge!important}[data-mihon=b] [data-mode-v2-group].mq-row{grid-area:hub!important}
[data-mihon] [data-mode-v2-solo-stage]>:not(button):not([data-mode-v2-hero-foot]){position:absolute!important;right:6px;top:6px;z-index:4;margin:0!important;height:auto!important;padding:2px 6px!important}
[data-mihon=a] [data-mode-v2-group] button{padding-left:6px!important}
[data-mihon=c] [data-rhythm-mode-hub]{height:62px;margin:0}[data-mihon=c] .mq-strip .mq-tag{position:absolute;right:44px;top:50%;margin:0;transform:translateY(-50%)}}
`;
exports.put=({n,css,W})=>{
 const root=document.querySelector('[data-rhythm-mode-select]');root.setAttribute('data-mihon',n);
 let st=document.getElementById('mqcss')||document.head.appendChild(Object.assign(document.createElement('style'),{id:'mqcss'}));st.textContent=css;
 document.querySelectorAll('.mq-row').forEach(e=>e.remove());
 const hub=document.querySelector('[data-rhythm-mode-hub]');if(!window.__hub0)window.__hub0=hub.innerHTML;
 const T='arm/Tiger-sword-L.png',M='arm/Mocchi-hammer-L.png',Z='arm/Suezo-staff-L.png',logo='images/ui/beat-quest-logo.webp';
 const kid=(u,l,b,w)=>`<img src="${u}" style="left:${l}px;bottom:${b}px;width:${w}px">`;
 if(n==='ima'){root.removeAttribute('data-mihon');hub.innerHTML=window.__hub0;return;}
 const land=W>600;
 if(n==='a'||n==='c'){
  let pic='';
  if(n==='a')pic=land?`<img src="${logo}" style="left:8px;top:8px;width:186px">`+kid(T,86,26,128)+kid(M,-6,4,136)+kid(Z,112,2,132)
     :`<img src="${logo}" style="left:6px;top:8px;width:150px">`+kid(T,220,16,116)+kid(M,146,3,116)+kid(Z,246,2,114);
  else pic=land?`<img src="${logo}" style="left:10px;top:6px;width:164px">`+kid(M,196,2,72)+kid(T,262,2,72)+kid(Z,326,2,70):`<img src="${logo}" style="left:4px;top:4px;width:104px">`+kid(T,102,12,66)+kid(M,56,1,66)+kid(Z,130,1,64);
  hub.innerHTML=`<span class="mq-pic" style="background-image:url(images/story-bg/bq_op_04_rock.jpg);background-size:${n==='a'?(land?'150%':'130%'):(land?'100%':'150%')} auto;background-position:${n==='a'?(land?'70% 25%':'100% 30%'):'50% 28%'}">${pic}</span><span class="mq-strip"><span>${n==='c'?'<i class="mq-tag" style="font-style:normal">体験版</i>':''}<b>ビートクエスト</b><small>演奏で戦う RPG</small></span>${n==='a'?'<i class="mq-tag" style="font-style:normal">体験版</i>':''}<span class="ar">›</span></span>`;
 }
 if(n==='b'){
  const src=document.querySelector('[data-rhythm-mode-dungeon]');const r=src.cloneNode(true);r.classList.add('mq-row');r.removeAttribute('data-rhythm-mode-dungeon');r.removeAttribute('data-rhythm-mode-dungeon-one');
  const wrap=document.createElement('section');wrap.setAttribute('data-mode-v2-group','solo-side');wrap.className='mq-row';wrap.style.cssText='display:block!important;grid-column:1/-1';wrap.appendChild(r);r.classList.remove('mq-row');r.style.cssText='width:100%;height:72px';
  const ico=r.querySelector('.mhms-ico');ico.innerHTML=`<span style="display:block;width:46px;height:46px;background:url(images/beat-quest-weapons/sword-L.webp) center/38px 38px no-repeat!important;-webkit-mask:none!important;mask:none!important;transform:none;position:absolute;inset:0"></span>`;ico.style.position='relative';
  const b=r.querySelector('b'),s=r.querySelector('small');b.textContent='ビートクエスト';s.textContent='演奏で戦う RPG';
  wrap.insertAdjacentHTML('beforeend',`<i class="mq-tag" style="font-style:normal">体験版</i><span class="kids">${kid(T,land?72:52,8,76)}${kid(M,land?16:2,2,76)}${kid(Z,land?122:102,1,74)}</span>`);
  const stage=document.querySelector('[data-mode-v2-solo-stage]');stage.after(wrap);
 }
 const I=(q,o)=>document.querySelectorAll(q).forEach(e=>{for(const [k,v] of Object.entries(o))e.style.setProperty(k,v,'important');});
 if(land){const at={a:['1/1/3/2','1/2/3/3','1/3/2/4','2/3/3/4'],c:['1/1/2/3','2/1/4/2','2/2/3/3','3/2/4/3']}[n];
  if(at){I('[data-rhythm-mode-hub]',{'grid-area':at[0]});I('[data-mode-v2-solo-stage]',{'grid-area':at[1]});I('[data-mode-v2-group=multi]',{'grid-area':at[2]});I('[data-mode-v2-group=solo-side]',{'grid-area':at[3]});}
  I('[data-mode-v2-board]',{'grid-template-columns':n==='a'?'minmax(0,1fr) minmax(0,1fr) 186px':'minmax(0,1fr) minmax(0,1.2fr)'});
  if(n==='a')I('[data-mode-v2-group]',{display:'grid','grid-template-columns':'minmax(0,1fr)','grid-template-rows':'57px 57px',gap:'8px',margin:'0','align-self':'start','align-content':'start'}),I('[data-mode-v2-group] button',{height:'57px','min-height':'0',margin:'0'}),I('[data-mode-v2-board]',{'grid-template-rows':'122px auto','row-gap':'8px'}),I('[data-rhythm-mode-solo]',{height:'170px',flex:'0 0 170px'}),I('[data-mode-v2-solo-stage]',{'align-self':'start'});
  if(n==='c'){I('[data-rhythm-mode-solo]',{height:'136px',flex:'0 0 136px'});I('[data-mode-v2-solo-stage]',{'align-self':'start'});}
 }
};
exports.css=css;
exports.home=()=>{const f=[...document.querySelectorAll('[data-home-fac]')].map(e=>e.getAttribute('data-home-fac'));const all=[...document.querySelectorAll('*')].filter(e=>e.children.length<3&&/β版/.test(e.textContent||'')&&e.getBoundingClientRect().width).pop();const beat=document.querySelector('[data-home-fac="rhythm"]');
 const c=all.cloneNode(true);const cs=all.getAttribute('class');const sr=all.getBoundingClientRect(),pr=all.offsetParent.getBoundingClientRect(),br=beat.getBoundingClientRect();c.textContent='ビートクエスト';const g=getComputedStyle(all);c.style.cssText=`position:absolute;left:auto;right:4px;top:${sr.top-pr.top+0}px;bottom:auto;font:${g.font};color:${g.color};background:${g.background};border:${g.border};border-radius:${g.borderRadius};padding:${g.padding};box-shadow:${g.boxShadow};white-space:nowrap;z-index:9`;
 (beat.offsetParent===all.offsetParent?beat:beat).appendChild(c);return [f,cs,JSON.stringify([sr,pr,br]),c.getBoundingClientRect().toJSON()];};
