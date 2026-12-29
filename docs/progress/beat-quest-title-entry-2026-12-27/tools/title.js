// 題の画面の見本。html(案, 絵) を返す
const css=`
.tt{position:fixed;inset:0;z-index:9999;container:tt/size;overflow:hidden;background:#171433;color:#fff8e6;font-family:inherit}
.tt *{box-sizing:border-box}
.tt .bg{position:absolute;inset:0;background-size:cover;background-repeat:no-repeat}
.tt .shade{position:absolute;left:0;right:0;bottom:0;height:34%;pointer-events:none}
.tt .logo{position:absolute;z-index:6;height:auto;filter:drop-shadow(0 3px 0 #1a1026) drop-shadow(0 6px 10px #1a102688)}
.tt .m{position:absolute;aspect-ratio:1;transform:translate(-50%,-100%)}
.tt .m img{position:absolute;inset:0;width:100%;height:100%}
.tt .m .tint{position:absolute;inset:0;-webkit-mask:var(--u) center/100% 100% no-repeat;mask:var(--u) center/100% 100% no-repeat;mix-blend-mode:soft-light}
.tt .sh{position:absolute;transform:translate(-50%,-50%);border-radius:50%}
.tt .act{position:absolute;z-index:8;display:flex;flex-direction:column;align-items:center}
.tt .act .mhg-plate{width:100%;min-height:54px;font-size:20px!important}
.tt .lead{margin:0;font-weight:900;letter-spacing:.06em;white-space:nowrap;text-shadow:0 0 3px #20142e,0 2px 0 #20142e,1px 0 0 #20142e,-1px 0 0 #20142e,0 -1px 0 #20142e}
.tt .tag{position:absolute;z-index:7;display:inline-flex;align-items:center;gap:6px;padding:3px 12px;font-weight:900;font-size:13px;line-height:1.4;color:#3a2814;background:#f3e2b8;border:2px solid #3a2814;border-radius:4px;box-shadow:0 2px 0 #3a2814;white-space:nowrap}
.tt .tag i{width:1px;height:12px;background:#8a6a3a}
.tt .lanes{position:absolute;inset:0;width:100%;height:100%}
`;
exports.css=css;
exports.html=(o)=>{const {bg,pos,size,ms,logo,act,tag,lead,shade,lanes,tint,go}=o;const st=x=>Object.entries(x).map(([k,v])=>`${k}:${v}`).join(';');
return `<div class="tt"><style>${css}</style><div class="bg" style="background-image:url(${bg});background-position:${pos};background-size:${size||'cover'}"></div>${lanes||''}${shade?`<div class="shade" style="${st(shade)}"></div>`:''}
${ms.map(m=>`<div class="sh" style="left:${m.x+(m.sx||0)}px;top:${m.y-(m.sy||4)}px;width:${m.w*(m.sw||.5)}px;height:${m.w*.09}px;background:radial-gradient(closest-side,${m.sc||'rgba(10,8,24,.72)'},${m.sc?m.sc.replace(/[\d.]+\)$/,'0.4)'):'rgba(10,8,24,.42)'} 55%,transparent)"></div>`).join('')}
${ms.map(m=>`<div class="m" style="left:${m.x}px;top:${m.y}px;width:${m.w}px;--u:url(${m.u})"><img src="${m.u}">${tint?`<div class="tint" style="background:${tint}"></div>`:''}</div>`).join('')}
<img class="logo" src="images/ui/beat-quest-logo.webp" style="${st(logo)}">
<span class="tag" style="${st(tag)}">体験版<i></i>第1章</span>
<div class="act" style="${st(act)}"><p class="lead" style="${st(lead)}">演奏で戦う RPG</p><button class="mhg-plate mh-button-x" type="button">${go||'はじめる'}</button></div></div>`;};
