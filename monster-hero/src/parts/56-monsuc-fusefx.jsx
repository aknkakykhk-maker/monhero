// モンサクの合体の演出(12/22 社長「合体とか…そういうのも全部改良してね」)。前の MonsucFuseShow(56-monsuc-fuse.jsx)と同じ受け口・同じ目印で、見せ方だけを替える
//   0 向かい合う … 2体がそれぞれの光の中に立つ  1 集まる … 体が白い光になり、粒が円盤石へ流れこむ
//   2 解き放つ … 一瞬静まり、光の柱と輪が走る    3 現れる … 白い影から色が付き、名前の板が出る
// モンスターの体は縮めない・傾けない(動かすのは位置と透明度だけ)。絵は足していない。押すと次の段・右下で全部とばせる・静かな表示では動かさない
// 円盤石を大きく回す形(12/22 社長「大きくして回す」): 回す円盤・光の柱と輪・石のかけら・音は、神殿の儀式と同じ部品(43-rite-engine.jsx・43-rite-fx.jsx)を呼ぶだけ。
//   その部品がまだ無い版では、下の CSS だけの形(小さな円盤石)で出る
const MSX_FZ_STEPS = Object.freeze([1200, 1500, 900]); // 0→1・1→2・2→3 に替わるまでのミリ秒
const MSX_FZ_SPIN = Object.freeze({ steps: Object.freeze([1200, 1980, 420]), ms: 1910, turns: 9, burst: 1350 }); // 回り始めて急に止まるまで 1910 + 静まる 70 → 柱。burst = 柱とかけらが消えるまで
// 合体の音(2026-12-22 社長「この音で入れる」・印 monsucNewSe / monsucBeta4 が入の時)。SPIN = 回る → 静まる / LIGHT = 光の柱から(現れる音も入っている)
const MSX_FZ_SND = Object.freeze({ spin: 'audio/se-su-fuse-spin.mp3', light: 'audio/se-su-fuse-light.mp3' });
const msxFzNewSe = () => typeof SuccessSound !== 'undefined' && typeof SuccessSound.newSe === 'function' && SuccessSound.newSe();
const msxFzHold = (src) => { let h = null; let off = false; SuccessSound.seFileHandle(src, { now: true }).then((x) => { h = x; if (off && x) x.stop(0.12); }).catch(() => {}); return () => { off = true; if (h) h.stop(0.12); }; }; // 返るのは、0.12秒で小さくして止める手
const msxFzCanSpin = () => typeof riteSpinDiscMount === 'function' && typeof riteBurstLight === 'function' && typeof riteBurstStones === 'function' && typeof riteBurstShards === 'function';
const MSX_FZ_CSS = `
.fz{position:fixed;inset:0;z-index:95;overflow:hidden;background:#0b0705;color:#fff;isolation:isolate}
.fz .fz-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 70%}
.fz .fz-dk{position:absolute;inset:0;background:radial-gradient(ellipse 75% 45% at 50% 66%,#0b070533,#0b0705e6);opacity:.55;transition:opacity 1s}.fz.st1 .fz-dk,.fz.st2 .fz-dk{opacity:1}.fz.st3 .fz-dk{opacity:.8}
.fz .fz-st{position:absolute;left:50%;bottom:25%;width:min(100vw,560px);height:min(50%,460px);transform:translateX(-50%)}
.fz .fz-m{position:absolute;bottom:0;width:42%;height:78%;transition:transform 1.35s cubic-bezier(.6,0,.75,.5),opacity .45s 1s}.fz .fz-m.a{left:3%}.fz .fz-m.b{right:3%}
.fz .fz-m img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}.fz .fz-m .wh,.fz .fz-c .wh{filter:brightness(0) invert(1) drop-shadow(0 0 10px #ffe9a8);opacity:0}.fz .fz-m .wh{transition:opacity .7s}
.fz.st1 .fz-m .wh{opacity:1}.fz.st1 .fz-m{opacity:0}.fz.st1 .fz-m.a{transform:translateX(52%)}.fz.st1 .fz-m.b{transform:translateX(-52%)}.fz.st2 .fz-m,.fz.st3 .fz-m{display:none}
.fz .fz-ft{position:absolute;bottom:-5%;width:46%;height:16%;border-radius:50%;background:radial-gradient(closest-side,#bfe4ffcc,#5fb0ff55 55%,#5fb0ff00);animation:fzGl 1.2s ease-in-out infinite alternate;transition:opacity .5s}.fz .fz-ft.a{left:1%}.fz .fz-ft.b{right:1%;background:radial-gradient(closest-side,#ffe9b0cc,#ffb04a55 55%,#ffb04a00)}.fz.st1 .fz-ft,.fz.st2 .fz-ft,.fz.st3 .fz-ft{opacity:0;animation:none}
.fz .fz-s{position:absolute;left:50%;bottom:16%;width:34%;max-width:170px;aspect-ratio:1;margin-left:max(-17%,-85px);opacity:0;transform:translateY(26px);transition:opacity .5s,transform 1.2s cubic-bezier(.2,.8,.3,1)}.fz .fz-s img{position:relative;width:100%;height:100%;object-fit:contain}.fz.st1 .fz-s,.fz.st2 .fz-s{opacity:1;transform:none}.fz.st3 .fz-s{opacity:0;transition:none}
.fz .fz-s i{position:absolute;inset:-95%;border-radius:50%;background:radial-gradient(closest-side,#fffbe8,#ffe08ae6 26%,#ffb04a80 50%,#ff8a2a2e 72%,#ff8a2a00);opacity:0;transform:scale(.4)}.fz.st1 .fz-s i{animation:fzCh 1.5s ease-in forwards}.fz.st2 .fz-s i{animation:fzHo .32s ease-out forwards}
.fz .fz-p{position:absolute;left:50%;bottom:36%;width:0;height:0}.fz .fz-p i{position:absolute;width:22px;height:22px;margin:-11px;border-radius:50%;background:radial-gradient(closest-side,#fff,#bfe4ff 45%,#5fb0ff00);opacity:0}.fz .fz-p i:nth-child(even){background:radial-gradient(closest-side,#fff,#ffe08a 45%,#ffb04a00)}.fz.st1 .fz-p i{animation:fzIn .75s cubic-bezier(.5,0,.9,.6) both;animation-delay:var(--d)}
.fz .fz-pl{position:absolute;left:50%;bottom:16%;width:min(58vw,300px);height:120vh;margin-left:max(-29vw,-150px);background:linear-gradient(90deg,#ffcf5c00,#ffd97a66 26%,#fffbe9f2 50%,#ffd97a66 74%,#ffcf5c00);-webkit-mask:linear-gradient(#000 88%,#0000);mask:linear-gradient(#000 88%,#0000);opacity:0;transform:scaleX(.04)}.fz.st2 .fz-pl{animation:fzPl .58s cubic-bezier(.1,.9,.2,1) .32s forwards}.fz.st3 .fz-pl{animation:fzPo 1.1s ease-out forwards}
.fz .fz-r{position:absolute;left:50%;bottom:19%;width:200px;height:64px;margin-left:-100px;border:5px solid #ffe6a0;border-radius:50%;opacity:0}.fz.st2 .fz-r{animation:fzRg .75s cubic-bezier(.1,.8,.3,1) .34s both}.fz.st2 .fz-r.n2{animation-delay:.46s}
.fz .fz-ry{position:absolute;left:50%;bottom:42%;width:150vmax;height:150vmax;margin:0 0 -75vmax -75vmax;background:repeating-conic-gradient(#ffd97a00 0 9deg,#ffd97a2e 12deg 15deg,#ffd97a00 18deg 24deg);-webkit-mask:radial-gradient(closest-side,#000,#0000 62%);mask:radial-gradient(closest-side,#000,#0000 62%);opacity:0}.fz.st3 .fz-ry{animation:fzGo .6s ease-out .15s forwards,fzRo 40s linear infinite}
.fz .fz-c{position:absolute;left:50%;bottom:0;width:62%;height:92%;margin-left:-31%;opacity:0}.fz.st3 .fz-c{opacity:1}.fz .fz-c img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%}.fz.st3 .fz-c .wh{animation:fzWh 1s ease-out forwards}
.fz .fz-cf{position:absolute;left:50%;bottom:-4%;width:70%;height:15%;margin-left:-35%;border-radius:50%;background:radial-gradient(closest-side,#fff3c4d9,#ffcf5c66 55%,#ffcf5c00);opacity:0;transition:opacity .4s}.fz.st3 .fz-cf{opacity:1}
.fz .fz-k{position:absolute;left:50%;bottom:42%}.fz .fz-k i{position:absolute;width:13px;height:13px;margin:-6px;background:linear-gradient(135deg,#fff,#ffd15c);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);opacity:0}.fz.st3 .fz-k i{animation:fzSp 1.5s cubic-bezier(.1,.7,.4,1) both;animation-delay:var(--d)}
.fz .fz-t{position:absolute;left:50%;top:9%;transform:translateX(-50%);max-width:92vw;padding:7px 20px;border:12px solid;border-image:var(--k-foot) 40 fill/14px stretch;color:#fff3d0;font-weight:900;font-size:16px;line-height:1.35;text-align:center;white-space:nowrap;text-shadow:0 2px 0 #2b1405}.fz .fz-t small{display:block;font-size:11px;color:#ffd976}.fz.st3 .fz-t b{font-size:20px}.fz.st2 .fz-t{opacity:0}
.fz .fz-n{position:absolute;left:16px;right:16px;bottom:22px;max-width:420px;margin:0 auto;min-height:54px;border:13px solid;border-image:var(--k-go) 48 fill/16px stretch;background:none;color:#fff;font-size:20px;font-weight:900;display:flex;align-items:center;justify-content:center;-webkit-text-stroke:5px #7a2506;paint-order:stroke fill;text-shadow:0 3px 0 #5b1a03;animation:fzGo .35s ease-out .75s both}
.fz .fz-d{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);filter:drop-shadow(0 10px 18px #000a);opacity:0;transition:opacity .5s}.fz .fz-d.on{opacity:1}.fz.st2 .fz-d,.fz.st3 .fz-d{opacity:0;transition:none}.fz .fz-d>canvas{position:absolute}.fz .fz-cv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fz .fz-gl{position:absolute;left:50%;top:44%;width:150vmin;height:150vmin;margin:-75vmin 0 0 -75vmin;border-radius:50%;background:radial-gradient(closest-side,#ffe9a8b3,#ffb04a59 34%,#ff8a2a1f 60%,#ff8a2a00);opacity:0}.fz.st1 .fz-gl{animation:fzCh 1.9s ease-in forwards}
.fz .fz-v{position:absolute;left:50%;top:44%;width:0;height:0}.fz .fz-v i{position:absolute;left:-30px;top:-5px;width:60px;height:10px;border-radius:50%;background:linear-gradient(90deg,#bfe4ff00,#bfe4ff 70%,#fff);opacity:0}.fz .fz-v i:nth-child(even){background:linear-gradient(90deg,#ffd97a00,#ffd97a 70%,#fff)}.fz.st1 .fz-v i{animation:fzVx 1.05s cubic-bezier(.45,0,.8,.6) both;animation-delay:var(--d)}
.fz.spin .fz-m{transition:transform 1.1s cubic-bezier(.6,0,.75,.5),opacity .5s .62s}.fz.spin.st1 .fz-m.a{transform:translate(56%,-26%)}.fz.spin.st1 .fz-m.b{transform:translate(-56%,-26%)}.fz.spin .fz-st{z-index:1}.fz.spin .fz-t,.fz.spin .fz-n{z-index:3}.fz.spin.st1 .fz-dk{transition-duration:1.8s}
@keyframes fzVx{0%{opacity:0;transform:rotate(var(--a)) translateY(calc(-1*var(--r))) scaleX(.7)}18%{opacity:1}85%{opacity:1}100%{opacity:0;transform:rotate(calc(var(--a) + 430deg)) translateY(-26px) scaleX(1.3)}}
@media(orientation:landscape) and (max-height:600px){.fz .fz-st{bottom:19%;height:62%}.fz .fz-t{top:3%;font-size:14px;padding:2px 14px}.fz .fz-n{bottom:8px;min-height:46px;max-width:320px}}
.fz.calm *{animation:none!important;transition:none!important}.fz.calm.st1 .fz-m{opacity:1;transform:none}.fz.calm.st3 .fz-ry{opacity:1}
@keyframes fzGl{from{opacity:.55}to{opacity:1}}@keyframes fzCh{0%{opacity:0;transform:scale(.3)}40%{opacity:.55;transform:scale(.55)}52%{opacity:.5;transform:scale(.5)}100%{opacity:1;transform:scale(1)}}@keyframes fzHo{0%{opacity:1;transform:scale(1)}100%{opacity:.35;transform:scale(.35)}}
@keyframes fzIn{0%{opacity:0;transform:translate(var(--x),var(--y))}25%{opacity:1}100%{opacity:.9;transform:translate(0,0) scale(.5)}}
@keyframes fzPl{0%{opacity:0;transform:scaleX(.04)}30%{opacity:1}100%{opacity:1;transform:scaleX(1)}}@keyframes fzPo{0%{opacity:1;transform:scaleX(1)}100%{opacity:.16;transform:scaleX(1.25)}}
@keyframes fzRg{0%{opacity:0;transform:scale(.2)}25%{opacity:1}100%{opacity:0;transform:scale(4)}}@keyframes fzGo{from{opacity:0}to{opacity:1}}@keyframes fzRo{to{transform:rotate(360deg)}}
@keyframes fzWh{0%,22%{opacity:1}100%{opacity:0}}@keyframes fzSp{0%{opacity:0;transform:translate(0,0) scale(.3)}20%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1)}}
`;
// 粒の出どころ(左右の体のあたり)と、現れたあとの星の行き先。毎回同じ形
const MSX_FZ_IN = Object.freeze(Array.from({ length: 18 }, (_, i) => ({ '--x': `${(i % 2 ? 1 : -1) * (96 + ((i * 29) % 70))}px`, '--y': `${-70 + ((i * 47) % 170)}px`, '--d': `${(0.1 + i * 0.04).toFixed(2)}s` })));
const MSX_FZ_SP = Object.freeze(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.3; const r = 130 + ((i * 37) % 60); return { '--x': `${Math.round(Math.cos(a) * r)}px`, '--y': `${Math.round(Math.sin(a) * r * 0.9)}px`, '--d': `${((i * 7) % 5) * 0.05}s` }; }));
// 渦になって吸い込まれる光
const MSX_FZ_VX = Object.freeze(Array.from({ length: 22 }, (_, i) => ({ '--a': `${(i * 137) % 360}deg`, '--r': `${150 + ((i * 41) % 90)}px`, '--d': `${(0.15 + i * 0.036).toFixed(2)}s` })));
// 演出が始まる前の用意(親を2体選んだ時に呼ぶ)。背景・生まれる1体の絵を読み、回す円盤を画面の外で作っておく(作るのに 0.1秒ほどかかり、始まってからだとコマが止まる)
const MSX_FZ_BG = 'images/success/scenes-3d/home-spring-night.webp';
const msxFzSize = () => Math.round(Math.min(window.innerWidth * 0.66, window.innerHeight * 0.52, 340));
let msxFzReady = null; // { size, box, disc: Promise }。1回の演出で使い切る
const msxFzDrop = () => { const r = msxFzReady; msxFzReady = null; if (r) r.disc.then((d) => d && d.free()).catch(() => {}); };
const msxFzMake = (size) => { const box = document.createElement('div'); ['rim', 'face', 'blur', 'sheen', 'glow'].forEach((k) => { const c = document.createElement('canvas'); c.setAttribute('data-disc', k); box.appendChild(c); }); return { size, box, disc: riteSpinDiscMount(box, { size, tone: 'gold', turns: MSX_FZ_SPIN.turns, easing: 'rise' }) }; };
const msxFzPrepare = (child) => {
  [MSX_FZ_BG, monsucFuseImg(child)].forEach((u) => { if (u) { const i = new Image(); i.src = u; if (i.decode) i.decode().catch(() => {}); } });
  if (monsucFuseCalm() || !msxFzCanSpin()) return;
  if (msxFzNewSe()) SuccessSound.preloadFiles([MSX_FZ_SND.spin, MSX_FZ_SND.light]);
  const size = msxFzSize(); if (msxFzReady && msxFzReady.size === size) return;
  msxFzDrop(); msxFzReady = msxFzMake(size); msxFzReady.disc.catch(() => {});
};
function MsxFuseFx({ a, b, child, childName, onDone }) {
  const calm = monsucFuseCalm();
  const [st, setSt] = React.useState(0);
  const [spin, setSpin] = React.useState(() => !calm && msxFzCanSpin()); // 円盤を描けない端末では、小さな円盤石の形へ戻す
  const box = React.useRef(null); const back = React.useRef(null); const front = React.useRef(null); const disc = React.useRef(null); const chip = React.useRef(null); const quiet = React.useRef([]); const lit = React.useRef(false); // lit = 光の柱の新しい音を鳴らした(現れる音も入っているので、きらめきを重ねない)
  const size = React.useMemo(msxFzSize, []);
  React.useEffect(() => { // 円盤を作る。離れる時に絵のメモリを返す
    if (!spin) return undefined;
    let gone = false;
    const made = msxFzReady && msxFzReady.size === size ? msxFzReady : msxFzMake(size); if (made === msxFzReady) msxFzReady = null;
    while (made.box.firstChild) box.current.appendChild(made.box.firstChild);
    made.disc.then((d) => { if (gone) { d.free(); return; } disc.current = d; d.run(0, 0); if (box.current) box.current.classList.add('on');
      const rim = box.current && box.current.querySelector('[data-disc="rim"]'); if (rim) { const c = document.createElement('canvas'); c.width = c.height = 64; const q = rim.width; c.getContext('2d').drawImage(rim, q * 0.42, q * 0.66, q * 0.12, q * 0.12, 0, 0, 64, 64); chip.current = c; } }).catch(() => { if (!gone) setSpin(false); });
    return () => { gone = true; quiet.current.forEach((f) => f()); if (disc.current) disc.current.free(); };
  }, [spin]);
  React.useEffect(() => { // 回す → 急に止まる → 柱・輪・かけら。時刻だけで絵が決まる
    if (!spin || (st !== 1 && st !== 2)) return undefined;
    const snd = (list) => { if (typeof riteSounds === 'function') { const f = riteSounds(list); quiet.current.push(f); return f; } return null; };
    let raf = 0; let t0 = 0;
    if (st === 1) {
      const off = msxFzNewSe() ? msxFzHold(MSX_FZ_SND.spin) : snd([[0, 'audio/se-raid-charge.mp3'], [1150, 'audio/se-ms-big-rise.mp3', 1900]]); // 上がる音の山(鳴らして 320ms 後)を、いちばん速く回る所(1.3〜1.8秒)に合わせる
      const step = (now) => { if (!t0) t0 = now; const p = Math.min(1, (now - t0) / MSX_FZ_SPIN.ms); if (disc.current) disc.current.run(p, Math.min(1, p * 2.2)); if (p < 1) raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
      return () => { cancelAnimationFrame(raf); if (off) off(); };
    }
    if (msxFzNewSe()) { lit.current = true; quiet.current.push(msxFzHold(MSX_FZ_SND.light)); } else snd([[0, 'audio/se-raid-boom.mp3'], [0, 'audio/se-ms-magic-l.mp3']]);
    const W = window.innerWidth; const H = window.innerHeight; const px = Math.min(1.5, window.devicePixelRatio || 1); const cs = [back.current, front.current].map((c) => { c.width = Math.round(W * px); c.height = Math.round(H * px); const x = c.getContext('2d'); x.scale(px, px); return x; });
    const o = { X: W / 2, Y: H * 0.44, R: size / 2, feet: H * 0.76, c0: '#fff0b4', col: (i) => (i % 3 ? '#ffb52e' : '#fff6d8'), tier: 1 };
    let live = true; // 次の段(現れる)へ進んでも、柱とかけらは最後まで出す。部品が消えたら止める
    const step = (now) => { if (!t0) t0 = now; const tb = now - t0; if (!live || !back.current || !front.current) return; const [xb, xf] = cs; for (const x of cs) { x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, H); } if (tb >= MSX_FZ_SPIN.burst) return; xb.globalCompositeOperation = 'lighter'; riteBurstLight(xb, o, tb); if (chip.current) riteBurstStones(xf, o, tb, chip.current); xf.globalCompositeOperation = 'lighter'; riteBurstShards(xf, o, tb); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); quiet.current.push(() => { live = false; cancelAnimationFrame(raf); });
    return undefined;
  }, [spin, st]);
  React.useEffect(() => {
    if (st >= 3) return undefined;
    const id = setTimeout(() => setSt((n) => Math.min(3, n + 1)), calm ? 400 : (spin ? MSX_FZ_SPIN.steps : MSX_FZ_STEPS)[st]);
    return () => clearTimeout(id);
  }, [st, spin]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe((spin && st < 3 && (msxFzNewSe() || typeof riteSounds === 'function')) || (st === 3 && lit.current) ? [] : st === 1 ? [['awQi', 0]] : st === 2 ? [['awFlash', calm ? 0 : 320]] : st === 3 && !calm ? [['awKira', 0]] : [], [st]);
  const stone = typeof DISC_STONE_BASE === 'string' ? DISC_STONE_BASE : 'images/disc-icons/disc-stone-base.PNG';
  const mon = (sp, k) => <div className={`fz-m ${k}`}><img src={monsucFuseImg(sp)} alt=""/><img className="wh" src={monsucFuseImg(sp)} alt=""/></div>;
  return (
    <div className={`fz st${st}${calm ? ' calm' : ''}${spin ? ' spin' : ''}`} data-monsuc-fuse-show={st} onClick={() => { if (st < 3) setSt((n) => Math.min(3, n + 1)); }}>
      <style>{MSX_FZ_CSS}</style>
      <img className="fz-bg" src={MSX_FZ_BG} alt=""/><div className="fz-dk"/>
      <i className="fz-ry"/>{spin ? <><i className="fz-gl"/><canvas className="fz-cv" ref={back} aria-hidden="true"/><div className="fz-d" ref={box} style={{ width: size, height: size }} aria-hidden="true"/><div className="fz-v">{MSX_FZ_VX.map((s, i) => <i key={i} style={s}/>)}</div></> : <i className="fz-pl"/>}
      <div className="fz-st">
        <i className="fz-ft a"/><i className="fz-ft b"/><i className="fz-cf"/>
        {st < 3 ? <>{mon(a, 'a')}{mon(b, 'b')}{spin ? null : <><div className="fz-s"><i/><img src={stone} alt=""/></div><div className="fz-p">{MSX_FZ_IN.map((s, i) => <i key={i} style={s}/>)}</div></>}</> : null}
        {spin ? null : <><i className="fz-r"/><i className="fz-r n2"/></>}
        <div className="fz-c">{st >= 1 ? <><img src={monsucFuseImg(child)} alt=""/><img className="wh" src={monsucFuseImg(child)} alt=""/></> : null}</div>
        <div className="fz-k">{st >= 3 ? MSX_FZ_SP.map((s, i) => <i key={i} style={s}/>) : null}</div>
      </div>
      {spin ? <canvas className="fz-cv" style={{ zIndex: 2 }} ref={front} aria-hidden="true"/> : null}
      <div className="fz-t"><small>合体</small>{st >= 3 ? <b>{childName}が生まれた!</b> : st >= 1 ? '2体の力が円盤石に集まっていく…' : '2体が1つになっていく…'}</div>
      {st >= 3 ? <button type="button" className="fz-n" onClick={(e) => { e.stopPropagation(); onDone(); }} data-monsuc-fuse-show-next>次へ ▶</button> : null}
      {typeof MsxFxSkip === 'function' ? <MsxFxSkip show={st < 3} onSkip={() => setSt(3)} attrs={{ 'data-monsuc-fuse-skip': 1 }}/> : null}
    </div>
  );
}
