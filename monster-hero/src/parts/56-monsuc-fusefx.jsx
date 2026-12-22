// モンサクの合体の演出(12/22 社長「合体とか…そういうのも全部改良してね」)。前の MonsucFuseShow(56-monsuc-fuse.jsx)と同じ受け口・同じ目印で、見せ方だけを替える
//   0 向かい合う … 2体がそれぞれの光の中に立つ  1 集まる … 体が白い光になり、粒が円盤石へ流れこむ
//   2 解き放つ … 一瞬静まり、光の柱と輪が走る    3 現れる … 白い影から色が付き、名前の板が出る
// モンスターの体は縮めない・傾けない(動かすのは位置と透明度だけ)。絵は足していない。押すと次の段・右下で全部とばせる・静かな表示では動かさない
const MSX_FZ_STEPS = Object.freeze([1200, 1500, 900]); // 0→1・1→2・2→3 に替わるまでのミリ秒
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
function MsxFuseFx({ a, b, child, childName, onDone }) {
  const calm = monsucFuseCalm();
  const [st, setSt] = React.useState(0);
  React.useEffect(() => {
    if (st >= 3) return undefined;
    const id = setTimeout(() => setSt((n) => Math.min(3, n + 1)), calm ? 400 : MSX_FZ_STEPS[st]);
    return () => clearTimeout(id);
  }, [st]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(st === 1 ? [['awQi', 0]] : st === 2 ? [['awFlash', calm ? 0 : 320]] : st === 3 && !calm ? [['awKira', 0]] : [], [st]);
  const stone = typeof DISC_STONE_BASE === 'string' ? DISC_STONE_BASE : 'images/disc-icons/disc-stone-base.PNG';
  const mon = (sp, k) => <div className={`fz-m ${k}`}><img src={monsucFuseImg(sp)} alt=""/><img className="wh" src={monsucFuseImg(sp)} alt=""/></div>;
  return (
    <div className={`fz st${st}${calm ? ' calm' : ''}`} data-monsuc-fuse-show={st} onClick={() => { if (st < 3) setSt((n) => Math.min(3, n + 1)); }}>
      <style>{MSX_FZ_CSS}</style>
      <img className="fz-bg" src="images/success/scenes-3d/home-spring-night.webp" alt=""/><div className="fz-dk"/>
      <i className="fz-ry"/><i className="fz-pl"/>
      <div className="fz-st">
        <i className="fz-ft a"/><i className="fz-ft b"/><i className="fz-cf"/>
        {st < 3 ? <>{mon(a, 'a')}{mon(b, 'b')}<div className="fz-s"><i/><img src={stone} alt=""/></div><div className="fz-p">{MSX_FZ_IN.map((s, i) => <i key={i} style={s}/>)}</div></> : null}
        <i className="fz-r"/><i className="fz-r n2"/>
        <div className="fz-c">{st >= 1 ? <><img src={monsucFuseImg(child)} alt=""/><img className="wh" src={monsucFuseImg(child)} alt=""/></> : null}</div>
        <div className="fz-k">{st >= 3 ? MSX_FZ_SP.map((s, i) => <i key={i} style={s}/>) : null}</div>
      </div>
      <div className="fz-t"><small>合体</small>{st >= 3 ? <b>{childName}が生まれた!</b> : st >= 1 ? '2体の力が円盤石に集まっていく…' : '2体が1つになっていく…'}</div>
      {st >= 3 ? <button type="button" className="fz-n" onClick={(e) => { e.stopPropagation(); onDone(); }} data-monsuc-fuse-show-next>次へ ▶</button> : null}
      {typeof MsxFxSkip === 'function' ? <MsxFxSkip show={st < 3} onSkip={() => setSt(3)} attrs={{ 'data-monsuc-fuse-skip': 1 }}/> : null}
    </div>
  );
}
