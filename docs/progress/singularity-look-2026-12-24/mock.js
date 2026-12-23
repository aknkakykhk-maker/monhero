// SINGULARITY の札の見本(r1223-180)。本物は直さず、撮る時に本物の画面へ差し込む。動きは transform と opacity だけ
(() => {
  const P = '.mh-sg-plate'.repeat(8);
  // 渦: 止まった絵(グラデーション)を1枚回すだけ。ぼかし(filter)は使わない
  const swirl = 'conic-gradient(from 20deg,#fff,#ffd35c 10%,#ff5fb4 24%,#6a1fb8 36%,#ffe9b0 50%,#fff 56%,#ffab3c 66%,#ff5fb4 78%,#6a1fb8 90%,#fff)';
  const ring = (inR) => `-webkit-mask:radial-gradient(closest-side,#0000 ${inR}%,#000 ${inR + 5}%,#000 80%,#0000 100%);mask:radial-gradient(closest-side,#0000 ${inR}%,#000 ${inR + 5}%,#000 80%,#0000 100%)`;
  const common = `
${P}>.sg-leak,${P}>.sg-hole,${P}>.sg-disk{position:absolute;pointer-events:none;margin:0!important}
${P}>.sg-leak{z-index:-2;inset:1px 3px;border-radius:10px;opacity:.7;box-shadow:0 0 9px 3px #ff6fc8,0 0 3px 1px #ffe9b0}
${P}[aria-pressed=true]>.sg-leak{opacity:.95;animation:sgBreath 2.4s ease-in-out infinite alternate}
${P}>.sg-hole{display:block}
${P}>.sg-hole>i{position:absolute;inset:0;border-radius:50%;background:${swirl};${ring(56)};opacity:.92}
${P}>.sg-hole::before{content:"";position:absolute;inset:19%;border-radius:50%;background:#000;box-shadow:0 0 0 2.5px #fff6d8,0 0 7px 3px #ffb52e}
${P}[aria-pressed=true]>.sg-hole>i{opacity:1;animation:sgSpin 7s linear infinite}
@keyframes sgSpin{to{transform:rotate(-360deg)}}@keyframes sgBreath{from{opacity:.55}to{opacity:1}}
@media (prefers-reduced-motion:reduce){${P} *{animation:none!important}}
${P}>span[data-rhythm-difficulty-name]{color:#fff!important;font-weight:900!important;-webkit-text-stroke:.6px #fff;text-shadow:0 0 1px #000,0 2px 0 #2a0f52,0 0 6px #000!important}
${P}>b{position:relative;color:#ffe27a!important;text-shadow:0 2px 0 #000,0 0 5px #000!important;letter-spacing:-.03em}`;
  const base = (on) => on
    ? 'linear-gradient(90deg,#ffb04a 0,#f0359c 9%,#7d1590 24%,#14031f 50%,#7d1590 78%,#f0359c 92%,#ffb04a 100%)!important'
    : 'linear-gradient(90deg,#e58a35 0,#c4247f 8%,#5c0f70 22%,#0b0114 48%,#5c0f70 80%,#c4247f 93%,#e58a35 100%)!important';
  const A = `${common}
${P}{gap:14px!important}
${P}::before{background:${base(false)};box-shadow:inset 0 0 0 2px #d8b35c,inset 0 -4px 0 #a9772a!important}
${P}[aria-pressed=true]::before{background:${base(true)};box-shadow:inset 0 0 0 3px #fde047,inset 0 -5px 0 #ffb52e!important}
${P}>span[data-rhythm-difficulty-name]{font-size:19px!important;letter-spacing:.1em!important;margin-right:0!important}
${P}>b{font-size:27px!important;width:50px;text-align:center}
${P}>.sg-hole{z-index:-1;width:62px;height:62px;top:50%;left:calc(50% + 88px - 6px);transform:translate(-50%,-50%) scaleY(.72)}
${P}[data-sg-size=wide]>span[data-rhythm-difficulty-name]{font-size:18px!important}${P}[data-sg-size=wide]>b{font-size:25px!important}
${P}[data-sg-size=low]>span[data-rhythm-difficulty-name]{font-size:16px!important}${P}[data-sg-size=low]>b{font-size:23px!important}
${P}[data-sg-size=low]>.sg-hole{width:54px;height:54px;transform:translate(-50%,-50%) scaleY(.62)}`;
  const B = `${common}
${P}{--sg-h:62px;--sg-gap:0px;flex-direction:column!important;gap:0!important;justify-content:flex-end!important;padding-bottom:6px!important}
${P}[data-sg-size]{--sg-h:50px;--sg-up:2px;--sg-gap:0px;padding-bottom:5px!important}
${P}::before{background:radial-gradient(ellipse 60% 90% at 50% 42%,#d02a8c 0,#560f6c 40%,#07010e 100%)!important;box-shadow:inset 0 0 0 2px #d8b35c,inset 0 -4px 0 #a9772a!important}
${P}[aria-pressed=true]::before{background:radial-gradient(ellipse 60% 90% at 50% 42%,#ff4fae 0,#861a92 42%,#14031f 100%)!important;box-shadow:inset 0 0 0 3px #fde047,inset 0 -5px 0 #ffb52e!important}
${P}>b{order:-1;font-size:31px!important;line-height:1!important}
${P}>span[data-rhythm-difficulty-name]{font-size:15px!important;letter-spacing:.26em!important;margin-right:-.26em!important}
${P}>.sg-hole{z-index:-1;width:88px;height:88px;top:calc(50% - 9px);left:50%;transform:translate(-50%,-50%) scaleY(.62)}
${P}>.sg-disk{z-index:-1;left:50%;top:calc(50% - 9px);width:92%;height:22px;transform:translate(-50%,-50%) rotate(-3deg);background:radial-gradient(closest-side,#fff 0,#ffd35c 34%,#ff5fb4bb 62%,#0000);opacity:.95}
${P}[data-sg-size]>b{font-size:26px!important}${P}[data-sg-size]>span[data-rhythm-difficulty-name]{font-size:13px!important}
${P}[data-sg-size]>.sg-hole{width:74px;height:74px;top:calc(50% - 8px)}${P}[data-sg-size]>.sg-disk{height:18px;top:calc(50% - 8px)}`;
  window.sgMock = (kind) => {
    document.getElementById('sg-mock')?.remove();
    const p = document.querySelector('.mh-sg-plate'); if (!p) return false;
    p.querySelectorAll('.sg-leak,.sg-hole,.sg-disk').forEach((x) => x.remove());
    if (kind === 'now') return true;
    const st = document.createElement('style'); st.id = 'sg-mock'; st.textContent = kind === 'a' ? A : B; document.head.append(st);
    const mk = (c, h = '') => { const e = document.createElement('i'); e.className = c; e.setAttribute('aria-hidden', 'true'); e.innerHTML = h; p.append(e); };
    mk('sg-leak'); if (kind === 'b') mk('sg-disk'); mk('sg-hole', '<i></i>');
    return true;
  };
})();
