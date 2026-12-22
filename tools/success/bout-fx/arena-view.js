// モンサクの試合の見本: 会場(奥行きのある重ね)・観客・灯り・地面の間合い・上の帯・技名の札・下のボタン。動きと演出は bout-fx の本体側。
// 使い方: const a = BoutArena.mount(場の要素, { venue:'cup', root:'リポジトリの根までの道', A:{name,face,hpMax}, B:{…} }); a.setHud({…}); a.cheer(3, 900)
//   カメラは場の要素の --cam-x(px)・--cam-y(px)・--cam-z(倍率)を読む。モンスターは z-index 2〜3 に置く
//   const c = BoutArena.controls(下の要素, { root, foe:[4つ], mine:[4つ] }); c.set({ dist, pick })
(function (g) {
  'use strict';
  const CSS = `
.ba-stage{position:relative;overflow:hidden;--cam-x:0px;--cam-y:0px;--cam-z:1}
.ba-scene{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;z-index:1;pointer-events:none}
.ba-mk{will-change:transform;position:absolute;left:50%;top:calc(var(--G) + 9px);z-index:1;transform:translate(calc((var(--cx,0px))*var(--cam-z) + var(--cam-x) - 50%),calc(var(--cam-y) + (var(--cam-z) - 1)*8px));display:flex;align-items:center;justify-content:center;width:46px;height:30px;border-radius:50%;font-size:19px;font-weight:900;color:#5a2508;background:radial-gradient(#fff6d2,#f3c65a);box-shadow:0 0 0 2px #7a4316,0 3px 0 2px #4a2608}
.ba-hud,.ba-say{will-change:transform}
.ba-hud{position:absolute;left:0;right:0;top:calc(8px + var(--safe,0px));z-index:7;display:grid;grid-template-columns:1fr 58px 1fr;align-items:start;padding:0 8px;gap:4px;color:#fff}
.ba-p{position:relative;padding-left:40px;height:58px}.ba-p.b{padding:0 40px 0 0;text-align:right}
.ba-p .fc{position:absolute;left:-2px;top:6px;width:48px;height:48px;border-radius:50%;z-index:2;background:radial-gradient(#ffe7b0,#c9843a);border:3px solid #ffd976;box-shadow:0 0 0 2px #6b3a14,0 3px 5px #000a;overflow:hidden}.ba-p.b .fc{left:auto;right:-2px}.ba-p .fc img{width:100%;height:100%;object-fit:cover;display:block}.ba-p.b .fc{background:radial-gradient(#ffd2b8,#a8452e)}
.ba-p .nm{position:relative;z-index:1;font-size:14px;font-weight:900;line-height:18px;padding:0 6px 0 10px;text-shadow:0 1px 0 #2b1708,0 0 4px #2b1708,0 0 4px #2b1708;white-space:nowrap}
.ba-b{position:relative;height:18px;margin-left:-2px;border-radius:0 9px 9px 0;background:#1a0c06;box-shadow:0 0 0 2px #ffd976,0 0 0 3.5px #6b3a14,0 4px 5px #0008;overflow:hidden}.ba-p.b .ba-b{border-radius:9px 0 0 9px;margin:0 -2px 0 0}
.ba-b i{position:absolute;inset:0;transform-origin:0 50%}.ba-p.b .ba-b i{transform-origin:100% 50%}.ba-b .lag{background:#ffefc0;transition:transform .5s ease .42s}.ba-b .cur{background:linear-gradient(#c8ff9a,#4fc23a 45%,#2b8a24);transition:transform .16s ease-out}.ba-b.low .cur{background:linear-gradient(#ffc08a,#f0502c 45%,#b01f16)}.ba-b.gu .cur{background:linear-gradient(#fff0a0,#ffb92e 45%,#d97a10)}
.ba-b b{position:absolute;right:8px;left:14px;top:0;font-size:14px;line-height:18px;text-align:right;-webkit-text-stroke:3px #2b1708;paint-order:stroke fill;font-variant-numeric:tabular-nums}.ba-p.b .ba-b b{right:14px;left:8px;text-align:left}
.ba-b.gu{height:13px;margin-top:6px;margin-right:16px}.ba-p.b .ba-b.gu{margin:6px 0 0 16px}.ba-b.gu b{font-size:11.5px;line-height:13px}.ba-b.gu b small{font-size:9.5px;margin-right:3px}
.ba-r{width:58px;height:58px;border-radius:50%;text-align:center;background:radial-gradient(#8a5228,#4a2710 72%);border:3px solid #ffd976;box-shadow:0 0 0 2px #6b3a14,inset 0 0 0 2px #2b1708,0 4px 6px #0009;color:#ffe9b8;line-height:1}.ba-r small{display:block;font-size:9px;font-weight:800;margin-top:8px}.ba-r b{font-size:23px;font-weight:900;text-shadow:0 2px 0 #2b1708}.ba-r em{display:block;font-style:normal;font-size:9.5px;font-weight:800;opacity:.85;margin-top:-1px}
.ba-say{position:absolute;left:10px;right:10px;bottom:8px;z-index:7;min-height:22px;border:9px solid;border-image:var(--talk) 34 fill/11px stretch;color:#3a2010;font-size:14px;font-weight:800;line-height:1.35;text-align:center}
.ba-plate{position:absolute;top:calc(73px + var(--safe,0px));z-index:7;max-width:74%;border:7px solid;border-image:var(--foot) 40 fill/11px stretch;color:#fff3d2;padding:0 5px;animation:baPl .22s cubic-bezier(.2,1.4,.4,1) both}.ba-plate.a{left:6px}.ba-plate.b{right:6px;text-align:right}.ba-plate b{display:block;font-size:18px;font-weight:900;line-height:1.1;text-shadow:0 2px 0 #2b1405;white-space:nowrap}.ba-plate small{display:block;line-height:1.25;letter-spacing:-.03em;font-size:10.5px;font-weight:800;color:#ffd98a}.ba-plate.big{border-image-source:var(--go)}.ba-plate.big b{font-size:22px;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill}.ba-plate.big small{color:#fff}
@keyframes baPl{from{opacity:0;transform:translateX(var(--fx)) scale(.9)}}
.ba-res{position:absolute;left:0;right:0;top:calc(92px + var(--safe,0px));z-index:8;text-align:center;pointer-events:none}.ba-res b{display:inline-block;font-size:72px;font-weight:900;line-height:1.1;letter-spacing:.04em;padding:0 12px;color:#ffd23f;background:linear-gradient(#fffbe0 18%,#ffe169 44%,#ff9d1e 60%,#ffd95c 88%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 1px #5b1a03) drop-shadow(0 3px 0 #7a2506) drop-shadow(0 3px 0 #5b1a03) drop-shadow(0 6px 8px #000b);animation:baRes .5s cubic-bezier(.2,1.5,.4,1) both}
.ba-res.lose b{background:linear-gradient(#fff,#b9c6e6);-webkit-background-clip:text;background-clip:text}.ba-res small{display:table;margin:2px auto 0;border:9px solid;border-image:var(--foot) 40 fill/12px stretch;padding:0 10px;color:#ffe6ac;font-size:15px;font-weight:900;line-height:1.3;animation:baRes .4s .28s cubic-bezier(.2,1.3,.4,1) both}@keyframes baRes{from{opacity:0;transform:scale(2.1)}55%{opacity:1}}
.ba-conf{position:absolute;inset:0;z-index:5;pointer-events:none;overflow:hidden}.ba-conf i{position:absolute;top:-14px;width:8px;height:13px;border-radius:2px;background:var(--c);animation:baConf var(--d) linear var(--a) both}@keyframes baConf{to{transform:translate(var(--x),520px) rotate3d(1,.6,.3,900deg)}}
.bc{background:#1c120b var(--desk) 50% 100%/cover;padding:6px 8px calc(6px);color:#fff;font-weight:800;box-sizing:border-box}.bc *{box-sizing:border-box}
.bc button{font:inherit;color:inherit;margin:0;padding:0;background:none;border:0}
.bc-f{display:grid;grid-template-columns:auto repeat(4,1fr);gap:5px;align-items:center;margin-bottom:6px;font-size:11.5px}.bc-f>span{color:#ffd9a0;line-height:1.2;font-size:11px}.bc-f button{height:34px;border-radius:8px;background:#1a0f08d9;border:1.5px solid #c9963f55;opacity:.62;line-height:1.15;color:#ffe9d0;white-space:nowrap;overflow:hidden}.bc-f button.now{opacity:1;background:linear-gradient(#8f2a18,#5a140c);border-color:#ff9a6a;box-shadow:0 0 9px #ff6a3a80}.bc-f b{color:#ffb08a;margin-right:3px}.bc-f .now b{color:#ffe08a}
.bc-m{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 6px;margin:12px 0 6px}
.bc-m button{position:relative;height:62px;border:11px solid;border-image:var(--boardoff) 40 fill/12px stretch;text-align:left;color:#efe9dc;opacity:.78}
@media (orientation:landscape) and (max-height:560px){.ba-say{font-size:13px;bottom:5px}.bc{display:flex;flex-direction:column;justify-content:space-evenly;padding:6px 10px 6px 8px}.bc>div{margin:0!important}.bc-f{grid-template-columns:repeat(4,1fr)}.bc-f>span{display:none}.bc-m{gap:20px 6px!important;padding-top:12px}.bc-m button{height:68px}.bc-m .n{font-size:15px}.bc-m .s{font-size:11px;margin-right:0}.bc-m .s b{font-size:18px}.bc-m .s span:last-child{position:absolute;right:-3px;top:-1px;font-size:10px}.bc-t{grid-template-columns:44px 44px 44px 1.1fr 1fr}.ba-plate{top:calc(70px + var(--safe,0px))}.ba-res{top:78px}.ba-res b{font-size:58px}}
@media (orientation:landscape) and (max-height:350px){.bc-m{gap:14px 4px!important;padding-top:9px}.bc-m button{height:50px;border-width:7px}.bc-m .n{font-size:13px;line-height:15px}.bc-m .s{font-size:9.5px;line-height:15px;margin:0}.bc-m .s b{font-size:14px}.bc-m .s span:last-child{display:none}.bc-m .d{top:-17px;height:18px;font-size:12px}.bc-a{gap:3px;grid-template-columns:repeat(4,minmax(0,1fr))}.bc-a button{height:44px;border-width:6px;font-size:11.5px;letter-spacing:-.09em;white-space:nowrap;overflow:hidden}.bc-a small{font-size:8.5px;letter-spacing:-.06em}.ba-b.gu b small{display:none}.ba-b.gu b{left:6px;right:6px}.bc-t{gap:3px;grid-template-columns:repeat(3,40px) minmax(0,1fr) minmax(0,1fr)}.bc-t button{font-size:11.5px;border-width:6px;white-space:nowrap;overflow:hidden}.bc-t small{display:block;font-size:9px}.bc-f{gap:3px;font-size:9px;letter-spacing:-.06em}.ba-p{padding-left:30px}.ba-p.b{padding:0 30px 0 0}.ba-p .fc{width:38px;height:38px}.ba-plate b,.ba-plate.big b{font-size:15px}.ba-plate small{font-size:9px}}
.bc-m button.on{border-image-source:var(--boardtag);color:#5a1a04;opacity:1}.bc-m .d{position:absolute;left:-6px;top:-22px;min-width:26px;height:21px;border-radius:11px;padding:0 7px;display:grid;place-items:center;background:#3a2010;color:#ffe9b8;border:2px solid #ffd976;font-size:14px;font-weight:900}
.bc-m .n{display:block;font-size:17px;font-weight:900;line-height:19px;white-space:nowrap}.bc-m .s{display:flex;justify-content:space-between;align-items:baseline;margin:1px -4px 0 0;font-size:11.5px;letter-spacing:-.03em;line-height:20px;white-space:nowrap}.bc-m .s b{font-size:18px;font-weight:900}.bc-m .on .s b{color:#b3200c}.bc-m .d.mv{background:#1767a8;color:#fff}
.bc-m button.pick{transform:scale(1.03);border-radius:11px;box-shadow:0 0 0 2px #ffe169,0 0 10px #ffd35a}
.bc-a{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-bottom:5px}.bc-a button{height:52px;border:9px solid;border-image:var(--board) 40 fill/11px stretch;color:#4a2408;font-size:15px;line-height:1.1;font-weight:900}.bc-a small{display:block;font-size:10.5px;font-weight:800;opacity:.85;white-space:nowrap}.bc-a .ki,.bc-t .ki{display:inline-block;width:19px;height:19px;vertical-align:-4px;margin-right:2px;background:var(--icons2) 0 0/600% auto}
.bc-a button.pick{border-image-source:var(--boardtag);transform:scale(1.04)}
.bc-t{display:grid;grid-template-columns:44px 44px 44px 1.2fr 1fr;gap:5px}.bc-t button{height:44px;border:8px solid;border-image:var(--foot) 40 fill/10px stretch;color:#ffe6ac;font-size:14px;line-height:1.1}.bc-t button.on{border-image-source:var(--boardtag);color:#6b1504}.bc-t small{font-size:10.5px}
`;
  // 本物の試合の画面の上に重ねるとき(bout-shoot.js): 場を画面の上いっぱいに広げ、前の会場・帯・札・下の列を隠す
  const BOUT = `[data-msc-root]{padding:0!important;overflow:hidden!important;background:#1c120b!important}
.msa-mv{display:block!important}.msa-main{position:static!important;background:none!important;height:auto!important}.msa-topline,.msa-foe,.msa-main>.msa-say,.msa-side{display:none!important}
.msa-stagebox{height:517px!important;min-height:0!important;width:100%}.msa-stagebox .msa-stage{border-radius:0!important;height:100%!important}
.bout-arena .msa-bg,.bout-arena .msa-floor,.bout-arena .msa-hud,.bout-arena .msa-rnd,.bout-arena .msa-bands,.bout-arena .msa-dist,.bout-arena .msa-plate:not(.ba-plate),.bout-arena .msa-endbig,.bout-arena .msa-end{visibility:hidden!important}
.bout-arena .msa-word{color:#ffe169!important;text-shadow:0 0 2px #5b1a03,0 4px 0 #7a2506,0 0 22px #ff9d1e!important}
.ba-ctl{position:absolute;left:0;right:0;top:517px;bottom:0;z-index:9}
@media (orientation:landscape) and (max-height:560px){.msa-stagebox{position:absolute!important;left:0;top:0;width:59.5vw!important;height:100vh!important}.ba-ctl{left:59.5vw;top:0}}
@media (orientation:landscape) and (max-height:350px){.msa-stagebox{width:52vw!important}.ba-ctl{left:52vw}}`;
  // 会場ごとの、絵の切り出しの高さ(正方形の絵の上からの割合)・松明の光・重ねる色。絵は tools/ui/render-kit/arena.py と pack.py で作る
  //   back … 奥の絵の上の位置と高さ / c … 観客の帯の上の位置 / fire … 松明の光の色(無い会場は null)/ shade … 客席にかぶせる暗さ
  const TALL = { back: [0, .77], c: .27 }, LOW = { back: [.13, .64], c: .33 };
  const VENUES = {
    debut: { ...LOW, label: 'デビュー戦', fire: null, shade: '#1e3a4a', shadeA: .08, vig: '#0f3a6a', vigA: .3, floor: .64 }, cup: { ...LOW, label: 'ふつうの大会', fire: ['#ffcf6a', '#ff8a2c'], shade: '#2a1444', shadeA: .22, floor: .64 },
    hero: { ...TALL, label: '上の大会', fire: ['#ffcf6a', '#ff7a2c'], shade: '#160a2e', shadeA: .16, vig: '#1a0b22', vigA: .42, floor: .64 }, summit: { ...TALL, label: '頂上決戦', fire: ['#c8f0ff', '#4a9cff'], shade: '#1a2a6a', shadeA: .1, vig: '#1a1f6a', vigA: .34, floor: .64 },
    'stadium-cup': { ...TALL, label: 'スタジアム(夕方)', fire: null, shade: '#2a1a40', shadeA: .1, vig: '#2a1444', vigA: .34, floor: .64 }, 'stadium-hero': { ...TALL, label: 'スタジアム(夜)', fire: null, shade: '#101a4a', shadeA: .1, vig: '#0a0f3a', vigA: .34, floor: .64 }, 'stadium-summit': { ...TALL, label: 'スタジアム(頂上)', fire: null, shade: '#101a5a', shadeA: .08, vig: '#0f1a5a', vigA: .3, floor: .64 },
    stadium: { ...TALL, label: 'スタジアム(昼)', fire: null, shade: '#1a3450', shadeA: .08, vig: '#0f3a6a', vigA: .3, floor: .64 },
  };
  const LAND = () => typeof matchMedia === 'function' && matchMedia('(orientation:landscape) and (max-height:560px)').matches; // 横画面: 左に場・右に技の札とボタン
  const FIRE = [[.037, .562], [.199, .558], [.333, .522], [.666, .522], [.798, .558], [.965, .562]];
  const DIST = ['零', '近', '中', '遠'];
  const el = (cls, html) => { const d = document.createElement('div'); d.className = cls; if (html != null) d.innerHTML = html; return d; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = () => { if (document.getElementById('ba-css')) return; const s = document.createElement('style'); s.id = 'ba-css'; s.textContent = CSS + (window.__bout || window.__boutLog ? BOUT : ''); document.head.appendChild(s); };
  const kitVars = (e, root) => { for (const k of ['talk', 'foot', 'go', 'board', 'boardoff', 'boardtag', 'desk', 'icons', 'icons2']) e.style.setProperty(`--${k}`, `url("${new URL(`${root}monster-hero/images/success/kit/${k}.webp`, location.href)}")`); };
  // 会場ぜんぶ(空・床・奥・観客・炎・足元の輪・ふちの暗がり)を、場の大きさの1枚のキャンバスに描く。重ねる枚数を減らして、塗り直しを軽くする
  //   描くのは、カメラが動いた時と、観客の番(ふだん毎秒4回・わく時12回)だけ。見せ場の背景で隠れている間(data-cover="1")・画面が裏の間は描かない
  const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function arenaScene(stage, cv, dir, venue, res = 1.5) {
    const V = VENUES[venue] || VENUES.cup, N = 1080, Y0 = N * V.back[0], BH = Math.round(N * V.back[1]), CY = N * V.c, x = cv.getContext('2d', { alpha: false }), mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    let W = 0, H = 0, G = 0, D = 1, sky = null, floor = null, base = null, live = null, lx = null, C = [], glow = null, vig = null, lv = 0, end = 0, ph = 0, next = 0, last = 0, cam = '', dirty = true, dead = false, was = false; const F = { a: 0, b: 0, ta: 0, tb: 0, d: 2, off: false, t: 0 };
    const load = (n) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${dir}${n}.webp`; });
    const grad = (g, x0, y0, x1, y1, stops) => { const a = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, c]) => a.addColorStop(p, c)); return a; };
    const hx = (a) => Math.round(a * 255).toString(16).padStart(2, '0'); const shade = (g, top, h) => { g.globalCompositeOperation = 'source-atop'; g.fillStyle = grad(g, 0, Y0 - top, 0, N * .75 - top, [[0, `${V.shade}00`], [.3, V.shade + hx(V.shadeA)], [.8, V.shade + hx(V.shadeA * .9)], [1, `${V.shade}00`]]); g.fillRect(0, 0, N, h); g.globalCompositeOperation = 'source-over'; };
    const RY0 = Math.max(0, Math.round(CY - N * .02 - Y0)), RH = Math.round(N * .665 - Y0) - RY0; // 観客と炎の帯
    function people() {
      const amp = [2.4, 6, 9, 11, 17][lv]; lx.clearRect(0, RY0, N, RH); lx.drawImage(base, 0, RY0, N, RH, 0, RY0, N, RH); lx.save(); lx.beginPath(); lx.rect(0, RY0, N, RH); lx.clip();
      C.forEach((c, i) => lx.drawImage(c, 0, CY - Y0 - Math.abs(Math.sin(ph * (i ? .86 : 1) + i * 1.9)) * amp)); lx.globalCompositeOperation = 'lighter';
      if (V.fire) FIRE.forEach(([fx, fy], i) => { const s = N * .2 * (1 + .1 * Math.sin(ph * 2.3 + i * 2.1) + .06 * Math.sin(ph * 5.1 + i)); lx.globalAlpha = .72 + .2 * Math.sin(ph * 3.1 + i * 1.7); lx.drawImage(glow, fx * N - s / 2, fy * N - Y0 - s / 2, s, s); }); lx.restore();
    }
    const num = (k, d) => { const v = parseFloat(stage.style.getPropertyValue(k)); return Number.isFinite(v) ? v : d; };
    function paint() {
      const cx = num('--cam-x', 0), cy = num('--cam-y', 0), z = num('--cam-z', 1), S = Math.max(W * 1.12, H * 1.05), L = (W - S) / 2, T = G - S * .8; const at = (s) => { const k = 1 + (z - 1) * s; x.setTransform(D * k, 0, 0, D * k, D * (W / 2 * (1 - k) + cx * s), D * (G * (1 - k) + cy * s)); };
      at(.2); x.drawImage(sky, L - S * .15, T - S * .12, S * 1.3, S * .65); at(1); x.drawImage(floor, L, T + S * .64, S, S * .36); at(.45); x.drawImage(live, L, T + S * V.back[0], S, S * BH / N); at(1);
      if (!F.off) { x.lineWidth = 2.5; [[F.a, '255,211,90'], [F.b, '255,122,92']].forEach(([px, c]) => { x.beginPath(); x.ellipse(px, G + 1, 46, 11.5, 0, 0, 7); x.fillStyle = `rgba(${c},.2)`; x.fill(); x.strokeStyle = `rgba(${c},.85)`; x.stroke(); x.beginPath(); x.ellipse(px, G + 1, 32, 7, 0, 0, 7); x.setLineDash([4, 3]); x.lineWidth = 1.4; x.strokeStyle = '#fff9'; x.stroke(); x.setLineDash([]); x.lineWidth = 2.5; });
        const n = F.d === 3 ? 6 : F.d === 2 ? 2 : 0, a = F.a + 40, w = F.b - F.a - 80; for (let i = 0; i < n; i++) { const m = (F.a + F.b) / 2, px = a + w * (i + .5) / n; if (Math.abs(px - m) * z < 25) continue; x.fillStyle = '#5a3410'; x.beginPath(); x.ellipse(px, G + 10, 8.5, 3.5, 0, 0, 7); x.fill(); x.fillStyle = '#f0cd80'; x.beginPath(); x.ellipse(px, G + 8, 8.5, 3.5, 0, 0, 7); x.fill(); } }
      x.setTransform(D, 0, 0, D, 0, 0); x.drawImage(vig, 0, 0, W, H);
    }
    function loop() {
      if (dead) return; if (cv.isConnected) was = true; else if (was) { stop(); return; } requestAnimationFrame(loop); const now = Date.now(); if (now - last < 30 || !W || !live || document.hidden || stage.dataset.cover === '1') return; if (now > end) lv = 0;
      if (now >= next && !REDUCE) { ph += .6; people(); next = now + (lv ? 84 : 250); dirty = true; } const c = `${stage.style.getPropertyValue('--cam-x')},${stage.style.getPropertyValue('--cam-y')},${stage.style.getPropertyValue('--cam-z')}`; if (c !== cam) { cam = c; dirty = true; }
      for (const [k, q] of [['a', 'ta'], ['b', 'tb']]) if (F[k] !== F[q]) { const v = F[q] - F[k]; F[k] = Math.abs(v) < .5 ? F[q] : F[k] + v * .22; dirty = true; } if (!dirty) return; dirty = false; last = now; paint();
    }
    function stop() { dead = true; }
    Promise.all(['sky', 'floor', 'back', 'c1', 'c2'].map(load)).then(([s, f, b, ...cs]) => {
      if (!b || !s || !f || dead) return; sky = s; floor = f; base = mk(N, BH); live = mk(N, BH); lx = live.getContext('2d'); let g = base.getContext('2d'); g.drawImage(b, 0, 0, N, BH); shade(g, Y0, BH); g.globalCompositeOperation = 'source-atop'; g.fillStyle = grad(g, 0, -BH * .1, N * .9, BH * .55, [[.24, '#ffd89a00'], [.31, '#ffd89a33'], [.39, '#ffd89a00'], [.47, '#ffd89a26'], [.56, '#ffd89a00']]); g.fillRect(0, 0, N, BH); g.fillStyle = grad(g, 0, N * .62 - Y0, 0, N * .74 - Y0, [[0, '#e8a06a00'], [.6, '#e8a06a3d'], [1, '#e8a06a00']]); g.fillRect(0, N * .62 - Y0, N, N * .12); lx.drawImage(base, 0, 0);
      C = cs.filter(Boolean).map((im) => { const c = mk(im.naturalWidth, im.naturalHeight), q = c.getContext('2d'); q.drawImage(im, 0, 0); shade(q, CY, c.height); return c; }); glow = mk(108, 108); g = glow.getContext('2d'); let a = g.createRadialGradient(54, 54, 0, 54, 54, 54); const [f0, f1] = V.fire || ['#ffcf6a', '#ff8a2c']; a.addColorStop(0, `${f0}80`); a.addColorStop(.34, `${f1}3a`); a.addColorStop(.7, `${f1}00`); g.fillStyle = a; g.fillRect(0, 0, 108, 108);
      vig = mk(195, 260); g = vig.getContext('2d'); g.fillStyle = grad(g, 0, 0, 0, 62, [[0, (V.vig || '#1a0b22') + hx(V.vigA || .6)], [1, `${V.vig || '#1a0b22'}00`]]); g.fillRect(0, 0, 195, 62); g.setTransform(1, 0, 0, 1.11, 97, 143); a = g.createRadialGradient(0, 0, 109, 0, 0, 176); a.addColorStop(0, '#0000'); a.addColorStop(1, V.vigA ? `${V.vig}${hx(V.vigA)}` : '#1a0b1e80'); g.fillStyle = a; g.fillRect(-100, -135, 200, 250); people(); dirty = true;
    }); requestAnimationFrame(loop);
    return { stop, size(w, h, gy) { const d = Math.min(res, window.devicePixelRatio || 1); if (w === W && h === H && gy === G && d === D) return; W = w; H = h; G = gy; D = d; cv.width = Math.round(W * D); cv.height = Math.round(H * D); dirty = true; }, feet(a, b, d, off) { F.ta = a; F.tb = b; if (!F.t) { F.t = 1; F.a = a; F.b = b; } if (F.d !== d || F.off !== off) dirty = true; F.d = d; F.off = off; }, cheer(l, ms) { lv = Math.max(0, Math.min(4, l)); end = Date.now() + ms; next = 0; } };
  }
  function mount(stage, o = {}) {
    css(); const bout = !!window.__boutLog; const root = o.root || (bout ? '../' : '../../../'); if (LAND()) o.safe = 0; else if (bout && o.safe == null) o.safe = 47; const dir = `${root}tools/success/bout-fx/arena/${o.venue || 'cup'}/`; kitVars(stage, root); stage.classList.add('ba-stage'); if (o.safe) stage.style.setProperty('--safe', `${o.safe}px`);
    const q = { a: { name: 'もちまる', face: `${root}monster-hero/images/monster-face-s/Mocchi.webp`, hpMax: 1150, ...o.A }, b: { name: 'ゴウリキ', face: `${root}monster-hero/images/monster-face-s/Golem.webp`, hpMax: bout ? 820 : 507, ...o.B } };
    const scene = document.createElement('canvas'); if (o.scene === false) scene.hidden = true; scene.className = 'ba-scene'; const mark = el('ba-mk');
    const gauge = (k) => `<div class="ba-b${k === 'gt' ? ' gu' : ''}" data-g="${k}"><i class="lag"></i><i class="cur"></i><b></b></div>`;
    const side = (s) => `<div class="ba-p ${s}"><div class="fc"><img src="${q[s].face}" alt=""></div><div class="nm">${esc(q[s].name)}</div>${gauge('hp')}${gauge('gt')}</div>`;
    const hud = el('ba-hud', `${side('a')}<div class="ba-r"><small>ラウンド</small><b></b><em></em></div>${side('b')}`); const say = el('ba-say');
    const first = stage.firstChild; [scene, mark].forEach((x) => stage.insertBefore(x, first)); stage.append(hud, say); const crowd = o.scene === false ? { stop() {}, size() {}, feet() {}, cheer() {} } : arenaScene(stage, scene, dir, o.venue || 'cup', o.res);
    const st = { hp: [q.a.hpMax, q.b.hpMax], guts: [50, 50], round: 1, roundMax: 30, dist: 2, say: '', plate: null }; let plateEl = null; let conf = null; const api = { scene, ground: 0, hud, cheer, setHud, layout, result, stop: crowd.stop };
    function layout() { const W = stage.clientWidth, H = stage.clientHeight; api.ground = Math.round(H * (o.ground || .8)); stage.style.setProperty('--S', `${Math.max(W, H)}px`); stage.style.setProperty('--G', `${api.ground}px`); stage.style.setProperty('--msa-ground', `${api.ground}px`); crowd.size(W, H, api.ground); draw(); }
    function draw() {
      const W = stage.clientWidth; const gap = [.30, .42, .55, .70][st.dist] || .55; const sp0 = (sel, v) => { const e = bout && stage.querySelector(sel); return e && e.style.left ? parseFloat(e.style.left) / 100 * W : v; }; const xa = st.xa != null ? st.xa : sp0('.msa-spot.on:not(.lb)', W * (1 - gap) / 2), xb = st.xb != null ? st.xb : sp0('.msa-spot.on.lb', W * (1 + gap) / 2);
      crowd.feet(xa, xb, st.dist, !!st.ended); mark.style.display = st.ended ? 'none' : ''; mark.textContent = DIST[st.dist]; mark.style.setProperty('--cx', `${(xa + xb) / 2 - W / 2}px`);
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
    function result(k, sub) { const old = stage.querySelector('.ba-res'); if (old) old.remove(); st.ended = k || null; draw(); if (!k) return; stage.append(el(`ba-res ${k}`, `<b>${k === 'win' ? '勝利!' : k === 'draw' ? '引き分け' : '負けた…'}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`)); }
    function cheer(lv, ms = 900) {
      crowd.cheer(lv, ms); if (lv < 4) return; if (conf) conf.remove(); const col = ['#ffd35a', '#ff6a5c', '#6fc7ff', '#8fe07a', '#ffffff', '#ff9ad0'];
      conf = el('ba-conf', Array.from({ length: 24 }, (_, i) => `<i style="left:${(i * 53) % 100}%;--c:${col[i % 6]};--d:${1.9 + (i * 7 % 10) / 7}s;--a:${(i * 11 % 13) / 14}s;--x:${(i % 2 ? 1 : -1) * (10 + i * 13 % 50)}px"></i>`).join('')); stage.append(conf); const c = conf; setTimeout(() => c.remove(), 4600);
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
  g.BoutArena = { mount, controls, css: CSS, FIRE, VENUES };
})(window);
