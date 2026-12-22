// モンサクの試合の見本: 会場(奥行きのある重ね)・観客・灯り・地面の間合い・上の帯・技名の札・下のボタン。動きと演出は bout-fx の本体側。
// 使い方: const a = BoutArena.mount(場の要素, { venue:'cup', root:'リポジトリの根までの道', A:{name,face,hpMax}, B:{…} }); a.setHud({…}); a.cheer(3, 900)
//   カメラは場の要素の --cam-x(px)・--cam-y(px)・--cam-z(倍率)を読む。モンスターは z-index 2〜3 に置く
//   const c = BoutArena.controls(下の要素, { root, foe:[4つ], mine:[4つ] }); c.set({ dist, pick })
(function (g) {
  'use strict';
  const CSS = `
.ba-stage{position:relative;overflow:hidden;--cam-x:0px;--cam-y:0px;--cam-z:1;--s:1}
.ba-l{position:absolute;left:calc(50% - var(--S)/2);top:calc(var(--G) - var(--S)*.8);width:var(--S);height:var(--S);transform-origin:50% 80%;transform:translate(calc(var(--cam-x)*var(--s)),calc(var(--cam-y)*var(--s))) scale(calc(1 + (var(--cam-z) - 1)*var(--s)));z-index:1;pointer-events:none}
.ba-l>img,.ba-c>img{max-width:none;position:absolute;left:0;width:100%;display:block}
.ba-sky{--s:.2}.ba-sky>img{left:-15%;width:130%;top:-12%;animation:baSky 60s linear infinite alternate}
.ba-back{--s:.45}.ba-floor{--s:1}
.ba-c{position:absolute;inset:0;animation:baHop 1.5s ease-in-out infinite}.ba-c.b{animation-duration:1.86s;animation-delay:-.7s}
.ba-back[data-ch="1"] .ba-c{animation-duration:.52s}.ba-back[data-ch="1"] .ba-c.b{animation-duration:.6s}
.ba-back:is([data-ch="2"],[data-ch="3"]) .ba-c{animation:baHop2 .4s ease-in-out infinite}.ba-back:is([data-ch="2"],[data-ch="3"]) .ba-c.b{animation-duration:.46s;animation-delay:-.2s}
.ba-back[data-ch="4"] .ba-c{animation:baHop3 .42s cubic-bezier(.3,.1,.5,1) infinite}.ba-back[data-ch="4"] .ba-c.b{animation-delay:-.21s}
@keyframes baSky{to{transform:translateX(6%)}}@keyframes baHop{50%{transform:translateY(-.28%)}}@keyframes baHop2{50%{transform:translateY(-.8%)}}@keyframes baHop3{50%{transform:translateY(-1.5%)}}
.ba-fire{position:absolute;width:20%;height:20%;margin:-10% 0 0 -10%;border-radius:50%;background:radial-gradient(#ffcf6a8c,#ff8a2c40 34%,#ff7a1c00 68%);mix-blend-mode:screen;animation:baFl 1.1s ease-in-out infinite}
@keyframes baFl{0%,100%{opacity:.72;transform:scale(.94)}35%{opacity:1;transform:scale(1.06)}60%{opacity:.8;transform:scale(.98)}80%{opacity:.95;transform:scale(1.03)}}
.ba-beam{position:absolute;left:0;top:8%;width:100%;height:70%;opacity:.5;background:linear-gradient(118deg,#ffd89a00 24%,#ffd89a40 31%,#ffd89a00 39%,#ffd89a2e 47%,#ffd89a00 56%)}
.ba-lit{position:absolute;inset:0;opacity:0;transition:opacity .35s;background:radial-gradient(60% 42% at 50% 46%,#ffe2a270,#ffb45a30 55%,#ffb45a00)}.ba-back:is([data-ch="3"],[data-ch="4"]) .ba-lit{opacity:1;transition-duration:.08s}
.ba-shade{position:absolute;left:0;right:0;top:13%;height:62%;background:linear-gradient(#2a144400,#2a14443d 30%,#2a144438 80%,#2a144400);-webkit-mask:linear-gradient(90deg,#000,#0009 50%,#000);mask:linear-gradient(90deg,#000,#0009 50%,#000)}
.ba-haze{position:absolute;left:0;right:0;top:62%;height:12%;background:linear-gradient(#e8a06a00,#e8a06a3d 60%,#e8a06a00)}
.ba-vig{position:absolute;inset:0;z-index:4;pointer-events:none;background:linear-gradient(#1a0b2299,#1a0b2200 24%),radial-gradient(90% 75% at 50% 55%,#0000 62%,#1a0b1e80)}
.ba-dust{position:absolute;inset:0;z-index:4;pointer-events:none}.ba-dust i{position:absolute;width:var(--w);height:var(--w);border-radius:50%;background:#ffdf9e;opacity:0;animation:baDust var(--d) linear var(--a) infinite}
@keyframes baDust{15%{opacity:.75}80%{opacity:.4}to{opacity:0;transform:translate(var(--x),-190px)}}
.ba-g{position:absolute;inset:0;z-index:1;transform-origin:50% var(--G);transform:translate(var(--cam-x),var(--cam-y)) scale(var(--cam-z));pointer-events:none}
.ba-ft{position:absolute;top:var(--G);width:104px;height:26px;margin:-11px 0 0 -52px;border-radius:50%;transition:left .5s cubic-bezier(.45,.05,.35,1)}.ba-ft::before,.ba-ft::after{content:"";position:absolute;inset:0;border-radius:50%}
.ba-ft::before{border:3px solid var(--c);box-shadow:0 0 10px var(--c),inset 0 0 12px var(--c);opacity:.75}.ba-ft::after{inset:5px 18px;border:1.5px dashed #fff8;opacity:.7}.ba-ft.a{--c:#ffd35a}.ba-ft.b{--c:#ff7a5c}
.ba-step{position:absolute;top:calc(var(--G) + 6px);height:22px;display:flex;align-items:center;justify-content:center;gap:7px;transition:left .5s,width .5s}
.ba-step i{width:20px;height:8px;border-radius:50%;background:linear-gradient(#ffe9b4,#c98f35);box-shadow:0 2px 0 #5a3410,0 0 7px #ffd35a99}.ba-step b{flex:none;width:34px;height:24px;border-radius:50%;display:grid;place-items:center;font:900 16px/1 inherit;font-size:16px;color:#5a2508;background:radial-gradient(#fff6d2,#f3c65a);box-shadow:0 0 0 2px #7a4316,0 3px 0 2px #4a2608,0 0 12px #ffd35a}
.ba-hud{position:absolute;left:0;right:0;top:calc(8px + var(--safe,0px));z-index:7;display:grid;grid-template-columns:1fr 58px 1fr;align-items:start;padding:0 8px;gap:4px;color:#fff}
.ba-p{position:relative;padding-left:40px;height:58px}.ba-p.b{padding:0 40px 0 0;text-align:right}
.ba-p .fc{position:absolute;left:-2px;top:6px;width:48px;height:48px;border-radius:50%;z-index:2;background:radial-gradient(#ffe7b0,#c9843a);border:3px solid #ffd976;box-shadow:0 0 0 2px #6b3a14,0 3px 5px #000a;overflow:hidden}.ba-p.b .fc{left:auto;right:-2px}.ba-p .fc img{width:100%;height:100%;object-fit:cover;display:block}.ba-p.b .fc{background:radial-gradient(#ffd2b8,#a8452e)}
.ba-p .nm{position:relative;z-index:1;font-size:14px;font-weight:900;line-height:18px;padding:0 6px 0 10px;text-shadow:0 1px 0 #2b1708,0 0 4px #2b1708,0 0 4px #2b1708;white-space:nowrap}
.ba-b{position:relative;height:18px;margin-left:-2px;border-radius:0 9px 9px 0;background:#1a0c06;box-shadow:0 0 0 2px #ffd976,0 0 0 3.5px #6b3a14,0 4px 5px #0008;overflow:hidden}.ba-p.b .ba-b{border-radius:9px 0 0 9px;margin:0 -2px 0 0}
.ba-b i{position:absolute;inset:0;transform-origin:0 50%}.ba-p.b .ba-b i{transform-origin:100% 50%}.ba-b .lag{background:#ffefc0;transition:transform .5s ease .42s}.ba-b .cur{background:linear-gradient(#c8ff9a,#4fc23a 45%,#2b8a24);transition:transform .16s ease-out}.ba-b.low .cur{background:linear-gradient(#ffc08a,#f0502c 45%,#b01f16)}.ba-b.gu .cur{background:linear-gradient(#fff0a0,#ffb92e 45%,#d97a10)}
.ba-b b{position:absolute;right:8px;left:14px;top:0;font-size:14px;line-height:18px;text-align:right;-webkit-text-stroke:3px #2b1708;paint-order:stroke fill;font-variant-numeric:tabular-nums}.ba-p.b .ba-b b{right:14px;left:8px;text-align:left}
.ba-b.gu{height:13px;margin-top:6px;margin-right:16px}.ba-p.b .ba-b.gu{margin:6px 0 0 16px}.ba-b.gu b{font-size:11.5px;line-height:13px}.ba-b.gu b small{font-size:9.5px;margin-right:3px}
.ba-r{width:58px;height:58px;border-radius:50%;text-align:center;background:radial-gradient(#8a5228,#4a2710 72%);border:3px solid #ffd976;box-shadow:0 0 0 2px #6b3a14,inset 0 0 0 2px #2b1708,0 4px 6px #0009;color:#ffe9b8;line-height:1}.ba-r small{display:block;font-size:9px;font-weight:800;margin-top:8px}.ba-r b{font-size:23px;font-weight:900;text-shadow:0 2px 0 #2b1708}.ba-r em{display:block;font-style:normal;font-size:9.5px;font-weight:800;opacity:.85;margin-top:-1px}
.ba-say{position:absolute;left:10px;right:10px;bottom:8px;z-index:7;min-height:22px;border:9px solid;border-image:var(--talk) 34 fill/11px stretch;color:#3a2010;font-size:14px;font-weight:800;line-height:1.35;text-align:center;filter:drop-shadow(0 3px 3px #0007)}
.ba-plate{position:absolute;top:calc(80px + var(--safe,0px));z-index:7;max-width:74%;border:11px solid;border-image:var(--foot) 40 fill/13px stretch;color:#fff3d2;padding:0 6px;filter:drop-shadow(0 4px 4px #000a);animation:baPl .22s cubic-bezier(.2,1.4,.4,1) both}.ba-plate.a{left:6px}.ba-plate.b{right:6px;text-align:right}.ba-plate b{display:block;font-size:20px;font-weight:900;line-height:1.15;text-shadow:0 2px 0 #2b1405;white-space:nowrap}.ba-plate small{font-size:11.5px;font-weight:800;color:#ffd98a}.ba-plate.big{border-image-source:var(--go)}.ba-plate.big b{font-size:24px;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill}.ba-plate.big small{color:#fff}
@keyframes baPl{from{opacity:0;transform:translateX(var(--fx)) scale(.9)}}
.ba-res{position:absolute;left:0;right:0;top:calc(92px + var(--safe,0px));z-index:8;text-align:center;pointer-events:none}.ba-res b{display:inline-block;font-size:72px;font-weight:900;line-height:1.1;letter-spacing:.04em;padding:0 12px;color:#ffd23f;background:linear-gradient(#fffbe0 18%,#ffe169 44%,#ff9d1e 60%,#ffd95c 88%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 1px #5b1a03) drop-shadow(0 3px 0 #7a2506) drop-shadow(0 3px 0 #5b1a03) drop-shadow(0 6px 8px #000b);animation:baRes .5s cubic-bezier(.2,1.5,.4,1) both}
.ba-res.lose b{background:linear-gradient(#fff,#b9c6e6);-webkit-background-clip:text;background-clip:text}.ba-res small{display:table;margin:2px auto 0;border:9px solid;border-image:var(--foot) 40 fill/12px stretch;padding:0 10px;color:#ffe6ac;font-size:15px;font-weight:900;line-height:1.3;animation:baRes .4s .28s cubic-bezier(.2,1.3,.4,1) both}@keyframes baRes{from{opacity:0;transform:scale(2.1)}55%{opacity:1}}
.ba-conf{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden}.ba-conf i{position:absolute;top:-14px;width:8px;height:13px;border-radius:2px;background:var(--c);animation:baConf var(--d) linear var(--a) both}@keyframes baConf{to{transform:translate(var(--x),520px) rotate3d(1,.6,.3,900deg)}}
.bc{background:#1c120b var(--desk) 50% 100%/cover;padding:6px 8px calc(6px);color:#fff;font-weight:800;box-sizing:border-box}.bc *{box-sizing:border-box}
.bc button{font:inherit;color:inherit;margin:0;padding:0;background:none;border:0}
.bc-f{display:grid;grid-template-columns:auto repeat(4,1fr);gap:5px;align-items:center;margin-bottom:6px;font-size:11.5px}.bc-f>span{color:#ffd9a0;line-height:1.2;font-size:11px}.bc-f button{height:34px;border-radius:8px;background:#1a0f08d9;border:1.5px solid #c9963f55;opacity:.62;line-height:1.15;color:#ffe9d0;white-space:nowrap;overflow:hidden}.bc-f button.now{opacity:1;background:linear-gradient(#8f2a18,#5a140c);border-color:#ff9a6a;box-shadow:0 0 9px #ff6a3a80}.bc-f b{color:#ffb08a;margin-right:3px}.bc-f .now b{color:#ffe08a}
.bc-m{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 6px;margin:12px 0 6px}
.bc-m button{position:relative;height:62px;border:11px solid;border-image:var(--boardoff) 40 fill/12px stretch;text-align:left;color:#efe9dc;filter:brightness(.8) saturate(.7)}
@media (orientation:landscape){.ba-say{font-size:13px}}
.bc-m button.on{border-image-source:var(--boardtag);color:#5a1a04;filter:none}.bc-m .d{position:absolute;left:-6px;top:-22px;min-width:26px;height:21px;border-radius:11px;padding:0 7px;display:grid;place-items:center;background:#3a2010;color:#ffe9b8;border:2px solid #ffd976;font-size:14px;font-weight:900}
.bc-m .n{display:block;font-size:17px;font-weight:900;line-height:19px;white-space:nowrap}.bc-m .s{display:flex;justify-content:space-between;align-items:baseline;margin:1px -4px 0 0;font-size:11.5px;letter-spacing:-.03em;line-height:20px;white-space:nowrap}.bc-m .s b{font-size:18px;font-weight:900}.bc-m .on .s b{color:#b3200c}.bc-m .d.mv{background:#1767a8;color:#fff}
.bc-m button.pick{transform:scale(1.03);filter:brightness(1.12) drop-shadow(0 0 8px #ffd35a)}
.bc-a{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:5px}.bc-a button{height:52px;border:9px solid;border-image:var(--board) 40 fill/11px stretch;color:#4a2408;font-size:15px;line-height:1.1;font-weight:900}.bc-a small{display:block;font-size:10.5px;font-weight:800;opacity:.85;white-space:nowrap}.bc-a .ki,.bc-t .ki{display:inline-block;width:19px;height:19px;vertical-align:-4px;margin-right:2px;background:var(--icons2) 0 0/600% auto}
.bc-a button.pick{border-image-source:var(--boardtag);transform:scale(1.04)}
.bc-t{display:grid;grid-template-columns:44px 44px 44px 1.2fr 1fr;gap:5px}.bc-t button{height:44px;border:8px solid;border-image:var(--foot) 40 fill/10px stretch;color:#ffe6ac;font-size:14px;line-height:1.1}.bc-t button.on{border-image-source:var(--boardtag);color:#6b1504}.bc-t small{font-size:10.5px}
@media (prefers-reduced-motion:reduce){.ba-c,.ba-fire,.ba-sky>img,.ba-dust i{animation:none}}
`;
  // 本物の試合の画面の上に重ねるとき(bout-shoot.js): 場を画面の上いっぱいに広げ、前の会場・帯・札・下の列を隠す
  const BOUT = `[data-msc-root]{padding:0!important;overflow:hidden!important;background:#1c120b!important}
.msa-mv{display:block!important}.msa-main{position:static!important;background:none!important;height:auto!important}.msa-topline,.msa-foe,.msa-main>.msa-say,.msa-side{display:none!important}
.msa-stagebox{height:517px!important;min-height:0!important;width:100%}.msa-stagebox .msa-stage{border-radius:0!important;height:100%!important}
.bout-arena .msa-bg,.bout-arena .msa-floor,.bout-arena .msa-hud,.bout-arena .msa-rnd,.bout-arena .msa-bands,.bout-arena .msa-dist,.bout-arena .msa-plate:not(.ba-plate),.bout-arena .msa-endbig,.bout-arena .msa-end{visibility:hidden!important}
.bout-arena .msa-word{color:#ffe169!important;text-shadow:0 0 2px #5b1a03,0 4px 0 #7a2506,0 0 22px #ff9d1e!important}
.ba-ctl{position:absolute;left:0;right:0;top:517px;bottom:0;z-index:9}`;
  const FIRE = [[.037, .562], [.199, .558], [.333, .522], [.666, .522], [.798, .558], [.965, .562]];
  const DIST = ['零', '近', '中', '遠'];
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; return d; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = () => { if (document.getElementById('ba-css')) return; const s = document.createElement('style'); s.id = 'ba-css'; s.textContent = CSS + (window.__bout || window.__boutLog ? BOUT : ''); document.head.appendChild(s); };
  const kitVars = (e, root) => { for (const k of ['talk', 'foot', 'go', 'board', 'boardoff', 'boardtag', 'desk', 'icons', 'icons2']) e.style.setProperty(`--${k}`, `url("${new URL(`${root}monster-hero/images/success/kit/${k}.webp`, location.href)}")`); };
  function mount(stage, o = {}) {
    css(); const bout = !!window.__boutLog; const root = o.root || (bout ? '../' : '../../../'); if (bout && o.safe == null) o.safe = 47; const dir = `${root}tools/success/bout-fx/arena/${o.venue || 'cup'}/`; kitVars(stage, root); stage.classList.add('ba-stage'); if (o.safe) stage.style.setProperty('--safe', `${o.safe}px`);
    const q = { a: { name: 'もちまる', face: `${root}monster-hero/images/monster-face-s/Mocchi.webp`, hpMax: 1150, ...o.A }, b: { name: 'ゴウリキ', face: `${root}monster-hero/images/monster-face-s/Golem.webp`, hpMax: bout ? 820 : 507, ...o.B } };
    const sky = el('ba-l ba-sky', `<img src="${dir}sky.webp" alt="">`);
    const back = el('ba-l ba-back', `<div class="ba-beam"></div><img src="${dir}back.webp" alt="" style="top:13%"><div class="ba-c"><img src="${dir}c1.webp" alt="" style="top:33%"></div><div class="ba-c b"><img src="${dir}c2.webp" alt="" style="top:33%"></div>${FIRE.map(([x, y], i) => `<i class="ba-fire" style="left:${x * 100}%;top:${y * 100}%;animation-delay:-${i * .37}s"></i>`).join('')}<div class="ba-shade"></div><div class="ba-haze"></div><div class="ba-lit"></div>`);
    const floor = el('ba-l ba-floor', `<img src="${dir}floor.webp" alt="" style="top:64%">`);
    const ground = el('ba-g', '<div class="ba-ft a"></div><div class="ba-ft b"></div><div class="ba-step"></div>');
    const vig = el('ba-vig'); const dust = el('ba-dust', Array.from({ length: 9 }, (_, i) => `<i style="left:${(i * 37 + 9) % 100}%;top:${58 + (i * 23) % 34}%;--w:${2 + i % 3}px;--d:${5 + i % 4 * 1.3}s;--a:-${i * 1.1}s;--x:${(i % 2 ? 1 : -1) * (12 + i * 4)}px"></i>`).join(''));
    const gauge = (k) => `<div class="ba-b${k === 'gt' ? ' gu' : ''}" data-g="${k}"><i class="lag"></i><i class="cur"></i><b></b></div>`;
    const side = (s) => `<div class="ba-p ${s}"><div class="fc"><img src="${q[s].face}" alt=""></div><div class="nm">${esc(q[s].name)}</div>${gauge('hp')}${gauge('gt')}</div>`;
    const hud = el('ba-hud', `${side('a')}<div class="ba-r"><small>ラウンド</small><b></b><em></em></div>${side('b')}`); const say = el('ba-say');
    const first = stage.firstChild; [sky, floor, back, ground].forEach((x) => stage.insertBefore(x, first)); stage.append(vig, dust, hud, say);
    const st = { hp: [q.a.hpMax, q.b.hpMax], guts: [50, 50], round: 1, roundMax: 30, dist: 2, say: '', plate: null }; let plateEl = null; let chT = 0; let conf = null; const api = { sky, back, floor, ground: 0, front: vig, hud, cheer, setHud, layout, result };
    function layout() { const W = stage.clientWidth, H = stage.clientHeight; api.ground = Math.round(H * (o.ground || .8)); stage.style.setProperty('--S', `${Math.max(W, H)}px`); stage.style.setProperty('--G', `${api.ground}px`); stage.style.setProperty('--msa-ground', `${api.ground}px`); draw(); }
    function draw() {
      const W = stage.clientWidth; const gap = [.30, .42, .55, .70][st.dist] || .55; const sp0 = (sel, v) => { const e = bout && stage.querySelector(sel); return e && e.style.left ? parseFloat(e.style.left) / 100 * W : v; }; const xa = st.xa != null ? st.xa : sp0('.msa-spot.on:not(.lb)', W * (1 - gap) / 2), xb = st.xb != null ? st.xb : sp0('.msa-spot.on.lb', W * (1 + gap) / 2);
      ground.querySelector('.ba-ft.a').style.left = `${xa}px`; ground.querySelector('.ba-ft.b').style.left = `${xb}px`; const sp = ground.querySelector('.ba-step'); sp.style.left = `${xa}px`; sp.style.width = `${xb - xa}px`;
      if (sp.dataset.d !== String(st.dist)) { sp.dataset.d = st.dist; const n = '<i></i>'.repeat(Math.max(0, st.dist - 1)); sp.innerHTML = `${n}<b>${DIST[st.dist]}</b>${n}`; }
      ['a', 'b'].forEach((s, i) => { const p = hud.querySelector(`.ba-p.${s}`); [['hp', st.hp[i], q[s].hpMax], ['gt', st.guts[i], 99]].forEach(([k, v, m]) => { const g_ = p.querySelector(`[data-g=${k}]`); const r = Math.max(0, Math.min(1, v / m)); g_.querySelectorAll('i').forEach((e) => { e.style.transform = `scaleX(${r})`; }); g_.classList.toggle('low', k === 'hp' && r <= .25); g_.querySelector('b').innerHTML = k === 'gt' ? `<small>ガッツ</small>${Math.round(v)}` : Math.round(v); }); });
      hud.querySelector('.ba-r b').textContent = st.round; hud.querySelector('.ba-r em').textContent = `/${st.roundMax}`; say.textContent = st.say || ''; say.style.display = st.say ? '' : 'none';
    }
    // 値は配列でも { A, B } でもよい
    const two = (v) => (v && !Array.isArray(v) && typeof v === 'object' ? [v.A, v.B] : v);
    let plKey = ''; let ctl = null; if (bout) ctl = boutControls(stage, root);
    function setHud(n0) {
      const n = { ...(n0 || {}) }; for (const k of ['hp', 'guts', 'hpMax', 'name']) if (n[k]) n[k] = two(n[k]); if (n.hpMax) { q.a.hpMax = n.hpMax[0]; q.b.hpMax = n.hpMax[1]; } if (n.name) ['a', 'b'].forEach((s, i) => { q[s].name = n.name[i]; hud.querySelector(`.ba-p.${s} .nm`).textContent = n.name[i]; });
      if (n.ended && !st.ended) result(n.ended === 'A' ? 'win' : 'lose', 'さざんか杯 ★★'); const pl = 'plate' in n ? n.plate : undefined; Object.assign(st, n); draw(); if (ctl) ctl(st); if (pl === undefined) return; const key = pl ? `${pl.side}${pl.name}${st.round}${pl.at}` : ''; if (key === plKey) return; plKey = key; if (plateEl) { plateEl.remove(); plateEl = null; } if (!pl) return;
      const s = String(pl.side || 'A').toLowerCase(); plateEl = el(`ba-plate ${s}${pl.big ? ' big' : ''}`, `<small>${pl.kind === 'int' || pl.kind === 'wise' ? 'かしこさ技' : 'ちから技'}${(pl.pct != null ? pl.pct : pl.p) != null ? `・命中 ${pl.pct != null ? pl.pct : pl.p}%` : ''}${pl.guts ? `・ガッツ −${pl.guts}` : ''}</small><b>${esc(pl.name)}</b>`); plateEl.style.setProperty('--fx', s === 'a' ? '-60px' : '60px'); if (pl.at) plateEl.style.animationDelay = `${pl.at}ms`; stage.append(plateEl);
    }
    // 勝ち負けの字。result('win'|'lose'|'draw', 下の小さい文) / result(null) で消す
    function result(k, sub) { const old = stage.querySelector('.ba-res'); if (old) old.remove(); if (!k) return; stage.append(el(`ba-res ${k}`, `<b>${k === 'win' ? '勝利!' : k === 'draw' ? '引き分け' : '負けた…'}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`)); }
    function cheer(lv, ms = 900) {
      back.dataset.ch = lv; clearTimeout(chT); chT = setTimeout(() => { delete back.dataset.ch; }, ms); if (lv < 4) return; if (conf) conf.remove(); const col = ['#ffd35a', '#ff6a5c', '#6fc7ff', '#8fe07a', '#ffffff', '#ff9ad0'];
      conf = el('ba-conf', Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 53) % 100}%;--c:${col[i % 6]};--d:${1.9 + (i * 7 % 10) / 7}s;--a:${(i * 11 % 13) / 14}s;--x:${(i % 2 ? 1 : -1) * (10 + i * 13 % 50)}px"></i>`).join('')); stage.append(conf); const c = conf; setTimeout(() => c.remove(), 4600);
    }
    layout(); if (typeof ResizeObserver === 'function') new ResizeObserver(layout).observe(stage); return api;
  }
  // 見本の試合の、下の技の札。出した技に合わせて、その間合いの札の中身が替わる(値は見本用)
  function boutControls(stage, root) {
    const host = el('ba-ctl'); stage.closest('[data-msc-root]').append(host); const t = (name, pct, guts, dmg, mv) => ({ name, pct, guts, dmg, mv }); const DMG = { もちき: 'C', ぺろりん: 'D', さくら吹雪: 'D', モッチ砲: 'C', 超モッチ砲: 'A' }, COST = { もちき: 24, ぺろりん: 21, さくら吹雪: 26, モッチ砲: 25, 超モッチ砲: 50 };
    const mine = [t('ローリンモッチ', 77, 21, 'E'), t('もちき', 78, 24, 'C'), t('さくら吹雪', 70, 26, 'D'), t('モッチ砲', 66, 25, 'C')]; const foe = [t('キック', 68), t('でこぴん', 64), t('のびーるパンチ', 55), t('大でこぴん', 41)]; let last = '';
    return (st) => {
      const p = st.plate, say = String(st.say || ''), me = say.startsWith('もちまる'); if (p && p.side === 'A') mine[st.dist] = t(p.name, p.p, p.guts || COST[p.name], DMG[p.name] || 'C'); if (p && p.side === 'B') foe[st.dist] = t(p.name, p.p);
      const pick = p && p.side === 'A' ? st.dist : !me ? null : /ガードし|身を守|ガード/.test(say) ? 'guard' : /ためた/.test(say) ? 'charge' : /近づ|前|つめ/.test(say) ? 'go' : /離|下が|後/.test(say) ? 'back' : null; const key = JSON.stringify([mine, foe, st.dist, pick, p && p.side]); if (key === last) return; last = key; controls(host, { root, foe, mine }).set({ dist: st.dist, pick });
    };
  }
  function controls(host, o = {}) {
    css(); const root = o.root || '../../../'; kitVars(host, root); host.classList.add('bc'); const card = (t, i) => (t ? `<button type="button" data-d="${i}"><span class="d${t.mv ? ' mv' : ''}">${DIST[i]}${t.mv ? ` → ${esc(t.mv)}` : ''}</span><span class="n">${esc(t.name)}</span><span class="s">命中<b>${t.pct}%</b><span>ガッツ ${t.guts}</span><span>威力 ${t.dmg}</span></span></button>` : `<button type="button" data-d="${i}"><span class="d">${DIST[i]}</span><span class="n" style="font-size:13px;opacity:.8">使える技なし</span></button>`);
    host.innerHTML = `<div class="bc-f"><span>相手<br>の技</span>${o.foe.map((t, i) => `<button type="button" data-d="${i}">${t ? `<b>${DIST[i]}</b>${t.pct}%<br>${esc(t.name)}` : `<b>${DIST[i]}</b>なし`}</button>`).join('')}</div><div class="bc-m">${o.mine.map(card).join('')}</div>
<div class="bc-a"><button type="button" data-k="back">◀ 後退<small>ガッツ −5</small></button><button type="button" data-k="guard">ガード<small>次の番まで</small></button><button type="button" data-k="charge">ためる<small>ガッツ +7</small></button><button type="button" data-k="go">前進 ▶<small>ガッツ −5</small></button></div>
<div class="bc-t"><button type="button" aria-label="止める">Ⅱ</button><button type="button" class="on">×1</button><button type="button">×2</button><button type="button">オート<small> 切</small></button><button type="button">背景<small> 闘技場</small></button></div>`;
    return { set({ dist, pick }) { host.querySelectorAll('.bc-f button').forEach((b) => b.classList.toggle('now', +b.dataset.d === dist)); host.querySelectorAll('.bc-m button').forEach((b) => { const i = +b.dataset.d; const t = o.mine[i]; b.classList.toggle('on', !!t && (i === dist || !!t.mv && Math.abs(i - dist) === 1)); b.classList.toggle('pick', pick === i); }); host.querySelectorAll('.bc-a button').forEach((b) => b.classList.toggle('pick', b.dataset.k === pick)); } };
  }
  if (window.__boutLog) css(); // 場の大きさは mount より前に決まるので、読んだ時に広げておく
  g.BoutArena = { mount, controls, css: CSS, FIRE };
})(window);
