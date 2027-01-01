// ===== モンヒロサクセスの「終わり」の見せ方(2026-12-31 社長「バトル中の次への表示もださいまま」「負けたときかな？」「見た目とかも全然まだ弱い」) =====
// 試合の終わり(MsxEnEnd = 舞台の中)・負けた後(MonsucCupLose)・優勝(MonsucCupWin)・育成の終わり(MsxR3GameOver)で同じ部品を使う。
//   題字と表彰台は自作の立体(tools/success/ending-props/render.js)。助手の全身と紙ふぶきもここに持つ(季節の行事には頼らない)
//   決まり: 主役のモンスターは大きく・助手は足元まで・題字は顔に重ねない・動く物に影のぼかし(filter)と重ね方の指定を付けない(重さ)
//   勝ち負けの計算・ごほうび・保存には触らない(見せるだけ)
const MSX_EN_W = { win: ['images/success/ending/w-win.webp', '勝ち！', 513 / 260], lose: ['images/success/ending/w-lose.webp', '負け…', 664 / 260], draw: ['images/success/ending/w-draw.webp', '引き分け', 799 / 260], champ: ['images/success/ending/w-champ.webp', '優勝！', 517 / 260], learn: ['images/success/ending/w-learn.webp', '覚えた！', 687 / 260], through: ['images/success/ending/w-through.webp', '勝ち抜け！', 872 / 260], over: ['images/success/ending/w-over.webp', '育成は ここまで…', 734 / 360] };
const MSX_EN_RAY = 'images/success/ending/ray.webp'; // 回る光の筋
const MsxEnWord = ({ k, className = '', ...at }) => { const [f, t, r] = MSX_EN_W[k] || MSX_EN_W.lose; return <b className={`en-w ${k} ${className}`} style={{ aspectRatio: String(r) }} {...at}><img src={f} alt={t} draggable={false}/></b>; };
// 足元まである助手の絵。服の決まり(56 の msxWearPick)を通し、全身の絵が無い時はいつもの体の絵
const msxEnBody = (aid, ex) => { const w = msxWho(aid); const u = w && typeof assistantFullBodyImage === 'function' ? msxWearPick(aid, ex, (e) => assistantFullBodyImage(w, e)) : null; return u || msxBody(aid, ex); };
// 助手の全身。how … 入ってくる動き(run 走ってくる・hop 跳ねてよろこぶ・stand そのまま)
const MsxEnAid = ({ aid, face, how = 'stand' }) => { const u = aid ? msxEnBody(aid, face) : null; return u ? <div className={`en-aid ${how}`} data-msx-en-aid={face}><i className="sd"/><img src={u} alt="" draggable={false}/></div> : null; };
// 紙ふぶきと光の粒(結果の画面だけ。試合の終わりの紙ふぶきは、重ねる画を増やさないよう舞台が描く)。bursts … [[ms, 何, 横(0〜1), 高さ(0〜1), 数], …]
//   1枚の canvas に描く。粒が無くなったら描くのをやめる(何も飛んでいない間は、毎コマの仕事をしない)
const msxEnStar = (() => { let c = null; return () => { if (c) return c; c = document.createElement('canvas'); const s = c.width = c.height = 64, x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff6cc'); g.addColorStop(0.3, '#ffd84a66'); g.addColorStop(1, '#ffd84a00'); x.fillStyle = g; x.fillRect(0, 0, s, s); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 3.5 : 30, t = i * Math.PI / 4; x.lineTo(32 + Math.cos(t) * r, 32 + Math.sin(t) * r); } x.fill(); return c; }; })();
const MSX_EN_PAPER = ['#ff4d5e', '#ffd23a', '#48c97a', '#5aa9ff', '#ffffff', '#ff8ac0'];
function MsxEnFx({ bursts }) {
  const box = useRef(null);
  useEffect(() => {
    const o = typeof msxTfxOpt === 'function' ? msxTfxOpt() : { lite: false, calm: false }, cv = box.current; if (!cv || o.calm) return undefined;
    const cx = cv.getContext('2d'), P = [], R = (a, b) => a + Math.random() * (b - a), d = Math.min(o.lite ? 1 : 1.5, window.devicePixelRatio || 1); let W = 0, H = 0, raf = 0, last = 0;
    const fit = () => { W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.max(1, Math.round(W * d)); cv.height = Math.max(1, Math.round(H * d)); }; fit();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, W, H);
      for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; const k = p.t / p.d; if (k >= 1) { P.splice(i, 1); continue; } const q = Math.pow(p.dr, dt * 60); p.vx *= q; p.vy = p.vy * q + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; cx.globalAlpha = k < 0.7 ? 1 : (1 - k) / 0.3;
        if (p.c) { p.rot += p.vr * dt; const c = Math.cos(p.t * p.f); cx.save(); cx.translate(p.x + Math.sin(p.t * 3 + p.rot) * 5, p.y); cx.rotate(p.rot * 0.4); cx.scale(1, Math.max(0.12, Math.abs(c))); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s * 0.35, p.s, p.s * 0.7); if (c < 0) { cx.fillStyle = '#00000055'; cx.fillRect(-p.s / 2, -p.s * 0.35, p.s, p.s * 0.7); } cx.restore(); }
        else { const s = p.s * (1 - 0.6 * k); cx.globalCompositeOperation = 'lighter'; cx.drawImage(msxEnStar(), p.x - s / 2, p.y - s / 2, s, s); cx.globalCompositeOperation = 'source-over'; } }
      cx.globalAlpha = 1; raf = P.length ? requestAnimationFrame(loop) : 0;
    };
    const T = bursts.map(([ms, k, x, y, n]) => setTimeout(() => {
      if (cv.clientWidth !== W || cv.clientHeight !== H) fit(); for (let i = 0; i < Math.round(n * (o.lite ? 0.45 : 1)); i++) {
        if (k === 'paper') { const a = R(-2.75, -0.4), v = R(260, 760); P.push({ t: 0, d: R(1.8, 3.1), x: W * x + R(-16, 16), y: H * y, vx: Math.cos(a) * v * 0.72, vy: Math.sin(a) * v, g: 330, s: R(6, 12), c: MSX_EN_PAPER[i % 6], rot: R(0, 6), vr: R(-7, 7), f: R(4, 9), dr: 0.968 }); }
        else { const a = R(0, 6.28), v = R(105, 420); P.push({ t: 0, d: R(0.5, 1.1), x: W * x, y: H * y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: 220, s: R(12, 30), dr: 0.92 }); } }
      if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
    }, ms));
    return () => { T.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf); };
  }, []);
  return <canvas ref={box} className="en-fx" aria-hidden="true"/>;
}
const MSX_EN_WIN_FX = [[260, 'paper', 0.12, 0.62, 60], [260, 'paper', 0.88, 0.62, 60], [700, 'spark', 0.5, 0.2, 34], [1200, 'paper', 0.5, 0.5, 50]];

// ---- 試合の終わり(舞台の上に重ねる)。モンスターは舞台(56-monsuc-boutfx-stage.jsx)が描く。操作の盤は画面の外へ下がる(56-monsuc-boutview.jsx の .mbv.over) ----
function MsxEnEnd({ win, sub, aid, onGo, reduce }) {
  const k = win === 'A' ? 'win' : win === 'draw' ? 'draw' : 'lose';
  const t0 = useRef(performance.now()); const go = onGo ? () => { if (performance.now() - t0.current > 500) onGo(); } : undefined; // 決着の直前から続けて押していても、題字の前に飛ばさない
  return (
    <div className={`msa-end en-end ${k === 'win' ? 'w' : 'l'} ${k}`} data-msc-end={k} onClick={go} style={onGo ? { pointerEvents: 'auto' } : undefined}>
      <style>{MSX_EN_CSS}</style>
      {!reduce && <i className="en-flash" aria-hidden="true"/>}
      <MsxEnWord k={k}/>{sub ? <small>{sub}</small> : null}
      <MsxEnAid aid={aid} face={k === 'win' ? 'excited' : k === 'draw' ? 'surprise' : 'troubled'} how={k === 'win' ? 'hop' : 'run'}/>
      {onGo ? <button type="button" className="msa-endgo en-go" data-msa-endgo><span>次へ</span></button> : null}
    </div>
  );
}

// ---- 結果の画面の上半分(会場や村の絵・助手・モンスター・題字) ----
function MsxEnScene({ bg, tone, word, wordAt, aid, face, how, mon, pose, podium, trophy, note, children, fx, ...at }) {
  const who = <div className={`en-mon ${pose || ''}`}><i className="sd"/><div className="b">{mon}</div>{pose === 'tired' ? <><u className="swt a"/><u className="swt b"/></> : null}</div>;
  return (
    <div className={`en-sc ${tone}`} {...at}>
      <img className="bg" src={bg} alt="" draggable={false}/><i className="sh"/>
      {tone === 'win' ? <i className="ray" aria-hidden="true"/> : null}
      <div className="flr">
        <MsxEnAid aid={aid} face={face} how={how}/>
        {podium ? <div className="podw">{who}<img className="pod" src="images/success/ending/podium.webp" alt="" draggable={false}/>{trophy ? <div className="en-tro">{trophy}</div> : null}</div> : who}
      </div>
      <MsxEnWord k={word} {...(wordAt || {})}/>
      {note ? <div className="en-note">{note}</div> : null}
      {children}
      {fx ? <MsxEnFx bursts={fx}/> : null}
    </div>
  );
}
// 「+60(いま 150)」を、大きい数と、小さい説明に分ける
const msxEnSplit = (v) => { const m = /^(.*?)[(（](.*)[)）]\s*(.*)$/.exec(String(v || '')); return m ? [m[1].trim(), [m[2], m[3]].filter(Boolean).join(' ')] : [String(v || ''), '']; };
// ごほうびの札: 絵が主役。1つずつ弾んで出る
const MsxEnPrizes = ({ rows, at = 0 }) => <div className={`en-pz n${Math.min(6, rows.length)}`} data-msc-win-small>{rows.map((r, i) => { const [n, sub] = msxEnSplit(r.v); return <div key={i} className="pzc" style={{ '--d': `${at + i * 0.13}s` }}><span className="i">{r.i}</span><span className="v">{n}</span><span className="k">{r.k}</span>{sub ? <small>{sub}</small> : null}</div>; })}</div>;

const MSX_EN_CSS = `
.en-w{display:block;margin:0}.en-w img{display:block;width:100%;height:100%}
.en-aid{position:absolute;bottom:0;z-index:2;pointer-events:none}.en-aid img{position:relative;display:block;height:100%;width:auto;max-width:none}
.en-aid .sd,.en-mon .sd{position:absolute;left:8%;right:8%;bottom:-2.5%;height:7%;border-radius:50%;background:radial-gradient(closest-side,#0009,#0000)}
.en-fx{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:6}
@keyframes enWord{0%{opacity:0;transform:var(--c,none) scale(2.3) rotate(-7deg)}55%{opacity:1;transform:var(--c,none) scale(.92) rotate(1.5deg)}78%{transform:var(--c,none) scale(1.05)}100%{opacity:1;transform:var(--c,none)}}
@keyframes enDrop{0%{opacity:0;transform:var(--c,none) translateY(-60px)}60%{opacity:1;transform:var(--c,none) translateY(6px)}100%{opacity:1;transform:var(--c,none)}}
@keyframes enHop{0%,52%,100%{transform:none}14%{transform:translateY(-7%) rotate(-3deg)}28%{transform:none}40%{transform:translateY(-4%) rotate(2deg)}}
@keyframes enIn{from{opacity:0;transform:translateX(-70%)}to{opacity:1;transform:none}}
@keyframes enRun{0%{opacity:0;transform:translateX(-120%)}8%{opacity:1}25%{transform:translateX(-84%) translateY(-4%)}42%{transform:translateX(-56%)}60%{transform:translateX(-28%) translateY(-4%)}80%{transform:translateX(3%) rotate(3deg)}100%{opacity:1;transform:none}}
@keyframes enUp{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes enPop{0%{opacity:0;transform:scale(.2)}60%{opacity:1;transform:scale(1.14)}100%{opacity:1;transform:none}}
@keyframes enSpin{to{transform:rotate(360deg)}}
@keyframes enFlash{0%{opacity:1}100%{opacity:0}}
@keyframes enTired{0%,100%{transform:rotate(-9deg) scale(1.02,.96)}50%{transform:rotate(-7deg)}}
@keyframes enSwt{0%{opacity:0;transform:none}20%{opacity:1}100%{opacity:0;transform:translate(var(--x),34px)}}
@keyframes enJoy{0%,100%{transform:none}12%{transform:scale(1.05,.93)}30%{transform:translateY(-9%) scale(.97,1.04)}48%{transform:none}56%{transform:scale(1.05,.94)}64%{transform:none}}
/* ---- 試合の終わり ---- */
.mbv .msa-end.en-end{display:block;padding:0;background:none;z-index:9}.en-end.l{background:none}
.en-end::before{content:'';position:absolute;left:0;right:0;top:0;height:46%;background:linear-gradient(#0b0716d9,#0b071600)}.en-end.lose::before{height:100%;background:radial-gradient(62% 30% at 62% 68%,#0a0e2400 35%,#0a0e24b8),linear-gradient(#070a1ca0,#070a1c00 40%)}
.en-end::after{content:'';position:absolute;left:0;right:0;bottom:0;height:26%;background:linear-gradient(#0b071600,#0b0716e6)}
.en-end .en-flash{position:absolute;inset:0;z-index:8;background:#fff;animation:enFlash .42s ease-out both}.en-end.lose .en-flash{background:#0b0d1f;animation-duration:.7s}
.mbv .msa-end.en-end>.en-w{--c:translateX(-50%);position:absolute;z-index:4;left:50%;top:calc(6.5% + var(--safe));width:min(76%,340px,62vh);transform:translateX(-50%);animation:enWord .52s cubic-bezier(.3,.9,.4,1) .3s both;font-size:0}
.mbv .msa-end.en-end.lose>.en-w,.mbv .msa-end.en-end.draw>.en-w{width:min(70%,310px,56vh);animation:enDrop .7s cubic-bezier(.3,.9,.4,1) .55s both}
.mbv .msa-end.en-end>small{position:absolute;z-index:4;left:50%;top:calc(27% + var(--safe));transform:translateX(-50%);white-space:nowrap}
.en-end .en-aid{left:0;bottom:15.5%;height:min(47%,96vw);z-index:3}.en-end .en-aid.hop{animation:enIn .45s cubic-bezier(.2,.9,.3,1.2) .75s both}.en-end .en-aid.hop img{animation:enHop 1.5s ease-in-out 1.3s infinite}.en-end .en-aid.run{animation:enRun .95s cubic-bezier(.3,.6,.5,1) 1.15s both}
.mbv .msa-end.en-end .en-go{position:absolute;z-index:7;left:50%;right:auto;bottom:calc(18px + env(safe-area-inset-bottom,0px));margin:0 0 0 -104px;width:208px;min-height:64px;padding:0;border:15px solid;border-image:var(--k-go) 48 fill/18px stretch;background:none;border-radius:0;pointer-events:auto;animation:enUp .4s ease-out 1.1s both;box-shadow:none}
.en-go{display:flex;align-items:center;justify-content:center}.en-go span{display:inline-flex;align-items:center;gap:8px;font:900 21px/1 "Hiragino Sans","Noto Sans CJK JP",sans-serif;color:#fff;-webkit-text-stroke:4px #7a2c06;paint-order:stroke fill;letter-spacing:.08em}
.en-go span::after{content:'';width:13px;height:17px;background:#fff6d8;clip-path:polygon(0 0,100% 50%,0 100%)}
.mbv.over .mbv-main{flex:1 1 100%}.mbv.over .mbv-desk{position:absolute;left:0;right:0;bottom:0;z-index:4;pointer-events:none;animation:enDesk .42s cubic-bezier(.5,0,.9,.5) both}
@keyframes enDesk{to{transform:translateY(106%);visibility:hidden}}@keyframes enDeskR{to{transform:translateX(106%);visibility:hidden}}
.mbv.over .mbv-say{position:absolute;left:8%;right:8%;bottom:calc(92px + env(safe-area-inset-bottom,0px));visibility:visible;z-index:10;animation:enUp .4s ease-out .95s both}
@media (orientation:landscape){.mbv.over .mbv-desk{left:auto;top:0;width:40.5vw;animation-name:enDeskR}.mbv .msa-end.en-end>.en-w,.mbv .msa-end.en-end.lose>.en-w,.mbv .msa-end.en-end.draw>.en-w{left:81%;top:14%;width:min(32%,420px,64vh)}.en-end .en-aid{left:12%;bottom:6%;height:78%}.mbv .msa-end.en-end .en-go{left:auto;right:calc(18px + env(safe-area-inset-right,0px));bottom:14px;margin:0;width:176px;min-height:56px}.mbv.over .mbv-say{left:auto;right:calc(14px + env(safe-area-inset-right,0px));width:236px;bottom:84px}.mbv .msa-end.en-end>small{left:81%;top:52%}}
/* ---- 結果の画面 ---- */
.msc-wrap.en{gap:0;max-width:none;height:100%;min-height:0}
.en-sc{position:relative;flex:1 1 0;min-height:320px;overflow:hidden;isolation:isolate;border:12px solid;border-image:var(--k-frame) 62/20px stretch}
.en-sc>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 70%}.en-sc>.sh{position:absolute;inset:0;background:radial-gradient(120% 70% at 50% 62%,#0000 40%,#0b071699),linear-gradient(#0b0716b0,#0b071600 34%)}
.en-sc.lose>.sh{background:linear-gradient(#10163ad0,#1a1c4a80 40%,#22183c66 72%,#0b0716a0)}.en-sc.over>.sh{background:linear-gradient(#1a1240d0,#3a1c4a60 40%,#5a2a1a22 72%,#0b071670)}
.en-sc>.ray{position:absolute;left:50%;top:58%;width:640px;height:640px;margin:-320px 0 0 -320px;background:url(${MSX_EN_RAY}) center/100% 100%;animation:enSpin 26s linear infinite}
.en-sc .flr{position:absolute;left:0;right:0;bottom:44px;height:calc(70% - 44px);z-index:2}.en-sc::after{content:'';position:absolute;z-index:1;left:0;right:0;bottom:0;height:34%;background:linear-gradient(#0b071600,#0b0716d9)}
.en-sc>.en-w{--c:translateX(-50%);position:absolute;z-index:5;left:50%;top:3.5%;width:min(66%,300px,46vh);transform:translateX(-50%);animation:enWord .52s cubic-bezier(.3,.9,.4,1) .12s both}.en-sc>.en-w:is(.lose,.over){animation:enDrop .6s cubic-bezier(.3,.9,.4,1) .12s both}
.en-note{position:absolute;z-index:5;left:50%;transform:translateX(-50%);bottom:8px;max-width:94%;text-align:center;font-size:12.5px;font-weight:900;line-height:1.35;color:#fff;-webkit-text-stroke:3px #1c0f08;paint-order:stroke fill;word-break:keep-all}.en-note .nw{display:inline-block}
.en-mon{position:absolute;z-index:3;left:62%;bottom:0;height:82%;aspect-ratio:1;transform:translateX(-50%)}.en-mon .b{position:absolute;inset:0;transform-origin:50% 100%}.en-mon .b :is(img,canvas){position:absolute;left:0;bottom:0;width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%}
.en-mon.tired .b{animation:enTired 2.1s ease-in-out infinite}.en-mon.joy .b{animation:enJoy 1.35s ease-in-out .5s infinite}
.en-mon .swt{position:absolute;top:12%;width:9px;height:13px;border-radius:60% 60% 60% 60%/80% 80% 45% 45%;background:linear-gradient(#e8fbff,#6cc4f2);border:1.5px solid #fff;animation:enSwt 1.7s ease-in infinite}.en-mon .swt.a{left:20%;top:22%;--x:-14px}.en-mon .swt.b{inset:22% 20% auto auto;--x:14px;animation-delay:.8s}
.en-sc .en-aid{left:3%;height:96%}.en-sc .en-aid.hop{animation:enIn .45s ease-out .35s both}.en-sc .en-aid.hop img{animation:enHop 1.5s ease-in-out .9s infinite}.en-sc .en-aid.run{animation:enIn .55s ease-out .3s both}
/* 表彰台: モンスター・台・トロフィーを1つの箱に積む。モンスターの足は台のまん中の段の上、トロフィーは右の段の上(どちらも台の幅で決まるので、画面の形が変わってもずれない) */
.en-sc .podw{--pw:min(74%,330px);position:absolute;bottom:0;height:100%;width:var(--pw);left:calc(59% - var(--pw)/2);display:flex;flex-direction:column;align-items:center;justify-content:flex-end}
.podw .pod{position:relative;z-index:1;flex:none;display:block;width:100%;height:auto;margin-top:-5.5%}.podw .en-mon{position:relative;left:auto;bottom:auto;flex:0 1 72%;min-height:0;height:72%;transform:none;animation:enPod .55s cubic-bezier(.3,1.3,.5,1) .3s both}
.podw .en-tro{position:absolute;z-index:4;left:61%;bottom:0;width:46%;margin-bottom:14%;transform-origin:50% 100%;animation:enPop .5s cubic-bezier(.3,1.2,.5,1) .85s both}.podw .en-tro::before{content:'';position:absolute;left:18%;right:14%;bottom:-3%;height:13%;border-radius:50%;background:radial-gradient(closest-side,#1c0a04d0,#1c0a0400)}.podw .en-tro .msx-cupart{position:relative;display:block;width:100%;height:auto;filter:none}
@keyframes enPod{from{opacity:0;transform:translateY(-46%)}to{opacity:1;transform:none}}
.en-sc .msc-pops{position:absolute;z-index:5;right:8px;top:32%;display:flex;flex-direction:column;align-items:flex-end;gap:5px}.en-sc .msc-pops b{font-size:19px;font-weight:900;color:#ffe45c;-webkit-text-stroke:5px #6a2408;paint-order:stroke fill;background:none;padding:0;border:0;animation:enPop .42s cubic-bezier(.3,1.3,.5,1) both}
.en-low{position:relative;flex:none;padding:8px 10px calc(10px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:8px}
.en-say{display:flex;align-items:center;min-height:52px;margin:0;padding:5px 14px;border:11px solid;border-image:var(--k-talk) 44 fill/15px stretch;color:#3b2010;font-size:14px;font-weight:900;line-height:1.4;line-break:strict;text-wrap:pretty}
.en-why{display:flex;align-items:center;gap:8px;padding:2px 4px;font-size:13px;font-weight:900;color:#ffe6ac;line-height:1.35}.en-why span{flex:1;min-width:0}.en-why b{flex:none;padding:3px 9px;border-radius:6px;background:#b3262e;color:#fff;font-size:12px}
.en-band{display:flex;align-items:center;justify-content:center;gap:10px;min-height:46px;padding:0 10px;border:10px solid;border-image:var(--k-go) 48 fill/14px stretch;color:#fff;font-weight:900;font-size:17px;-webkit-text-stroke:4px #7a2c06;paint-order:stroke fill;animation:enPop .5s cubic-bezier(.3,1.2,.5,1) .7s both}.en-band .i{font-size:22px;-webkit-text-stroke:0;line-height:1}.en-band .i img{width:28px;height:28px;object-fit:contain;display:block}.en-band em{font-style:normal;color:#ffe45c}
.en-pz{display:grid;grid-template-columns:repeat(6,1fr);gap:8px 4px;padding:2px 0}.en-pz .pzc{grid-column:span 2;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0;padding:0;text-align:center;animation:enPop .42s cubic-bezier(.3,1.3,.5,1) var(--d) both}.en-pz.n5 .pzc:nth-child(4),.en-pz.n2 .pzc:first-child{grid-column:2/span 2}.en-pz.n4 .pzc,.en-pz.n1 .pzc{grid-column:span 3}.en-pz.n1 .pzc{grid-column:1/-1}
.en-pz .i{font-size:38px;line-height:1}.en-pz .i :is(img,.msx-ke){width:46px;height:46px;object-fit:contain;display:block}.en-pz .v{font-size:17px;font-weight:900;color:#ffe45c;-webkit-text-stroke:4px #2b1405;paint-order:stroke fill;line-height:1.15}.en-pz .k{font-size:12px;font-weight:900;color:#ffe6ac;white-space:nowrap}.en-pz small{font-size:10.5px;font-weight:800;color:#e9d3b0;line-height:1.2}
.en-foot{display:flex;gap:8px}.en-foot>button{flex:1;min-width:0;min-height:58px;padding:0 4px;border:14px solid;border-image:var(--k-go) 48 fill/17px stretch;background:none;border-radius:0;box-shadow:none}.en-foot>button.sub{flex:0 0 38%;border-image:var(--k-foot) 40 fill/13px stretch;border-width:11px;color:#4a2408;font-size:14px;font-weight:900}
/* やり直し: 砂時計を2つ並べて選ぶ */
.en-glass{display:grid;grid-template-columns:1fr 1fr;gap:8px}.en-glass h3{grid-column:1/-1;margin:0;text-align:center;font-size:16px;font-weight:900;color:#fff;-webkit-text-stroke:4px #2b1405;paint-order:stroke fill}.en-glass h3 small{display:inline-block;margin-left:8px;font-size:12px;color:#ffe45c;-webkit-text-stroke:3px #2b1405}.en-glass p{grid-column:1/-1;margin:0;text-align:center;font-size:12px;font-weight:800;color:#ffe6ac}
.en-glass button{position:relative;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0;min-height:128px;padding:0 2px 2px;border:13px solid;border-image:var(--k-board) 40 fill/15px stretch;background:none;border-radius:0;color:#3b2010;font-weight:900;font-size:13px;line-height:1.25;text-align:center;box-shadow:none}.en-glass button img{height:62px;width:auto;margin-top:-4px}.en-glass button:not(:disabled) img{animation:enGl 3.2s ease-in-out infinite}.en-glass button small{display:block;font-size:11px;font-weight:800;color:#7a4a1c}.en-glass button .n{position:absolute;right:-4px;top:-6px;min-width:34px;padding:2px 7px;border-radius:99px;background:#7a2c06;color:#ffe45c;font-size:15px;text-align:center}.en-glass button .n small{display:inline;font-size:11px;color:#fff}
.en-glass button:disabled{filter:grayscale(.75) brightness(.72)}.en-glass .quit{grid-column:1/-1;min-height:46px;justify-content:center;border-width:9px;border-image:var(--k-foot) 40 fill/12px stretch;font-size:14px;color:var(--kc-foot,#ffe6ac);text-shadow:0 2px 0 #2b1405}
@keyframes enGl{0%,70%,100%{transform:none}78%{transform:rotate(-12deg)}88%{transform:rotate(180deg)}96%{transform:rotate(180deg)}}
/* 育成の歩み */
.v-body>.en-sc.over,.en-sc.over{min-height:max(300px,calc(var(--mh-vh) - 366px))}.en-sc.over>.en-w{width:min(78%,330px,50vh)}
.en-steps{display:flex;justify-content:space-around;gap:6px}.en-steps div{text-align:center;font-size:12px;font-weight:900;color:#ffe6ac}.en-steps b{display:block;font-size:28px;line-height:1.05;color:#fff;-webkit-text-stroke:5px #2b1405;paint-order:stroke fill}
.en-keep{margin:0;text-align:center;font-size:12px;font-weight:800;color:#e9d3b0;line-height:1.45;word-break:keep-all}
@media (max-width:359px){.en-pz .k{font-size:9.5px!important;letter-spacing:-.04em}.en-pz .v{font-size:13px!important}.en-glass button{min-height:112px;font-size:12px}.en-glass button img{height:48px}.en-pz .i{font-size:30px}.en-pz .i :is(img,.msx-ke){width:36px;height:36px}.en-sc{min-height:232px}.en-low{gap:6px;padding-top:6px}}
@media (orientation:landscape){.msc-wrap.en{flex-direction:row}.en-sc{flex:1 1 54%;min-height:0}.en-low{flex:0 0 46%;overflow-y:auto;justify-content:center;padding-right:calc(10px + env(safe-area-inset-right,0px))}.en-sc>.en-w{width:min(52%,250px,58vh)}.en-glass button{min-height:104px}.en-glass button img{height:44px}.en-sc .podw{--pw:min(74%,420px)}}
/* 背の低い画面(iPhone の上下の帯が出ている時・小さい機種): 場面と「次へ」を残し、ごほうびは1列に、ひとことはしまう */
@media (orientation:portrait) and (max-height:700px){.en-sc{min-height:190px}.en-sc.over{min-height:max(210px,calc(var(--mh-vh) - 330px))}.en-low{gap:6px;padding-top:6px}.en-sc>.en-w{width:min(56%,34vh)}.en-sc.over>.en-w{width:min(56%,31vh);top:2%}.en-sc .flr{bottom:34px;height:calc(76% - 34px)}.en-sc.over .flr{height:calc(68% - 34px)}.en-note{font-size:11.5px;bottom:4px}
.msc-wrap.en .en-say{display:none}.en-pz{display:flex;justify-content:space-around;gap:2px}.en-pz .pzc{flex:1 1 0}.en-pz small{display:none}.en-pz .i :is(img,.msx-ke){width:36px;height:36px}.en-pz .v{font-size:14.5px}.en-pz .k{font-size:10.5px;white-space:normal;line-height:1.15}.en-band{min-height:36px;font-size:15px}.en-foot>button{min-height:52px}
.en-glass button{min-height:104px}.en-glass button img{height:46px}.en-why{font-size:12px}.en-sc .msc-pops b{font-size:16px}}
/* タブレット・PC の広い画面: 場面の3人を寄せて大きく、下の段はまん中に集めて字も大きく */
@media (min-width:600px) and (min-height:701px) and (orientation:portrait){.en-sc .podw{--pw:min(52%,430px)}.podw .en-mon{flex-basis:64%;height:64%}.en-sc .en-aid{left:max(3%,calc(50% - 400px))}.en-sc>.en-w{width:min(46%,330px,28vh)}.en-note{font-size:16px}.en-sc .msc-pops{right:max(8px,calc(50% - 400px));top:30%}.en-sc .msc-pops b{font-size:26px}
.en-low{width:100%;max-width:640px;margin:0 auto}
.mbv .msa-end.en-end>.en-w{width:min(60%,460px,40vh)}.mbv .msa-end.en-end .en-go{width:260px;margin-left:-130px}.en-end .en-aid{left:max(0px,calc(50% - 400px))}}
@media (min-width:600px) and (min-height:701px){.en-low{gap:12px;padding-top:12px}.en-pz .i{font-size:52px}.en-pz .i :is(img,.msx-ke){width:64px;height:64px}.en-pz .v{font-size:24px}.en-pz .k{font-size:15px}.en-pz small{font-size:13px}.en-band{min-height:58px;font-size:23px}.en-say{font-size:18px;min-height:66px}.en-why{font-size:16px}.en-foot>button{min-height:70px}.en-foot .en-go span{font-size:25px}.en-glass h3{font-size:21px}.en-glass h3 small,.en-glass p{font-size:15px}.en-glass button{min-height:164px;font-size:17px}.en-glass button img{height:84px}.en-glass button small{font-size:14px}.en-steps div,.en-keep{font-size:15px}.en-steps b{font-size:38px}}
@media (prefers-reduced-motion:reduce){.en-end *,.en-sc *,.en-low *,.mbv.over .mbv-desk{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
