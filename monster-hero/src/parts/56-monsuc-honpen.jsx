// ===== モンヒロサクセスの「助手のお話(メインストーリー)」の見せ方(2027-01-01。1枚に8行を一度に出し、モンスターが吹き出しに隠れていた) =====
//   1行ずつ送る。行ごとに場所と寄り(カット)が替わる。吹き出しは上の空、人物は下の地面: どの行でも人物に重ならない(ふだんの出来事・休む・遊ぶの場面は吹き出しが下)
//   文は台本のまま。区切りを変えただけで、効き目・保存(run.out・mh_monsuc_run_v1)・見た印には触らない。どこまで読んだかは保存しない(開き直すと、選ぶ前の始め か 選んだ後の始め から)
//   表 MSX_HO に無い話は、いままでの1枚の画面のまま(56-monhero-success-main.jsx の MsxEvent)
//   表の読み方: 話 → 行の名前(台本の id の終わり。呼び方の段の b・c・d は外す)→ カット
//     at 場所 / z 絵の寄り / aid [横(0〜1), 高さ(人物の場所に対する倍率。1より大きいと足が枠の下へ出る寄り), 動き, 地の文の時の顔] / mon [横, 高さ, しぐさ]
//     pan 'run' 走る横流し / koma 3つの場所のコマ割り / fx 粒の出る所 / se [[音, ms], …]
//   t … 話の題字の時の場所 / last … 選ぶ前の最後の行の名前(選んだ直後に、下に敷く場所)/ a.res・b.res … 読み終えて、結果を並べている間のカット(吹き出しは出ない)
const MSX_HO_PIC = Object.freeze({ // [絵(null は育成の家の昼), 縦横の比, 地面が始まる高さ(絵の割合), まん中に見せる横の所, 寄り]
  yard: [null, 936 / 1176, 0.66, 0.3, 1.12],
  square: ['images/success/daily/places/square-tate.webp', 1170 / 2532, 0.49, 0.5, 1.1],
  snack: ['images/success/daily/places/snackshop-tate.webp', 1170 / 2532, 0.525, 0.5, 1.08],
  hill: ['images/success/daily/places/hillroad-tate.webp', 1170 / 2532, 0.465, 0.5, 1.12],
});
const MSX_HO = Object.freeze({
  'scn.mua.ep1': {
    t: { at: 'yard' }, last: 'mua2',
    narr1: { at: 'yard', pan: 'run', aid: [0.66, 0.92, 'run', 'excited'], mon: [0.27, 0.56, 'run'], se: [80, 330, 580, 830, 1080, 1330, 1580, 1830].map((t) => ['actStep', t]) },
    mua1: { at: 'square', aid: [0.38, 1.42, 'pop'], mon: [0.81, 0.5, 'joy'], se: [['actLeap', 60]] },
    narr2: { at: 'hill', koma: [['snack', 0.3, 'drool', 0.8, 'happy'], ['square', 0.7, 'joy', 0.2, 'excited'], ['hill', 0.32, 'run', 0.8, 'wink']], se: [['qLeap', 60], ['qLeap', 620], ['qLeap', 1180], ['qShine', 1650]] },
    mua2: { at: 'hill', aid: [0.32, 0.96, 'sway'], mon: [0.75, 0.6, 'look'] },
    'a.mua1': { at: 'hill', z: 1.25, pan: 'dash', mon: [0.6, 0.82, 'run'], aid: [0.17, 0.6, 'hop'], fx: [[250, 'spark', 0.62, 0.62, 44], [1300, 'spark', 0.5, 0.7, 26]], se: [60, 260, 460, 660, 860, 1060].map((t) => ['actStep', t]).concat([['qShine', 250]]) },
    'b.mua1': { at: 'snack', aid: [0.22, 0.94, 'giggle'], mon: [0.68, 0.66, 'glue'], se: [['actStep', 120], ['actStep', 300]] },
    mua3: { at: 'hill', z: 1.08, aid: [0.4, 1.42, 'wink'], mon: [0.82, 0.52, 'joy'], fx: [[350, 'spark', 0.55, 0.4, 40]], se: [['qShine', 300]] },
    'a.res': { at: 'hill', aid: [0.25, 0.97, 'hop', 'excited'], mon: [0.7, 0.74, 'joy'] },
    'b.res': { at: 'hill', aid: [0.25, 0.97, 'hop', 'excited'], mon: [0.7, 0.74, 'joy'] },
  },
});
const MSX_HO_WORD = Object.freeze({ 1: ['images/success/ending/w-ep1.webp', 534 / 260] }); // 話の題字(tools/success/ending-props/render.js の w-ep1)
function msxHoOf(scene) { return (typeof MsxEnAid === 'function' && typeof MscMyMon === 'function' && MSX_HO[scene]) || null; }
const msxHoKey = (scene, id) => String(id || '').slice(scene.length + 1).replace(/(\d)[b-d]$/, '$1');
const msxHoSrc = (at, turn) => MSX_HO_PIC[at][0] || msxHomeBg('day', turn);
// 絵を枠いっぱいに敷く。地面の始まりが、枠の上から g の高さに来るように置く
const msxHoFit = (at, w, h, z = 1, g = 0.66) => { const [, r, gy, fx, z0] = MSX_HO_PIC[at], W = Math.max(w, h * r) * z0 * z, H = W / r, on = (b, v, p) => Math.max(b - v, Math.min(0, p)); return { width: W, height: H, left: on(w, W, w / 2 - W * fx), top: on(h, H, h * g - H * gy), room: Math.max(0, W - w) }; };

// 1つの場所の絵。pan … 走る時の横流し
const MsxHoPic = ({ at, turn, w, h, z, g, pan, cls }) => { const { room, ...st } = msxHoFit(at, w, h, z, g); return <div className={`ho-pic ${cls}`} data-msx-ho-at={at}><img className={pan ? `pan ${pan}` : ''} src={msxHoSrc(at, turn)} alt="" draggable={false} style={{ ...st, ...(pan ? { left: 0, '--p': `${-room}px` } : {}) }}/></div>; };

// lines … [{ id, who, e, t }]。part … 'q'(選ぶ前)か 'a'・'b'(選んだ後)。onEnd … 選ぶ前は最後の行が出た時、選んだ後は最後の行を送った時に1回
function MsxHonpen({ run, scene, part, ep, lines, nameOf, onEnd }) {
  const s = run.s, T = MSX_HO[scene], calm = typeof msxFxCalm === 'function' && msxFxCalm(), n = lines.length, q = part === 'q';
  const [i, setI] = useState(q && !calm ? -1 : 0), [hold, setHold] = useState(false); // -1 題字 / 0〜 行 / n 読み終えた。hold … 初めての人への案内の窓(56-monsuc-beta.jsx)が重なっている間は、題字を始めない
  const root = useRef(null), say = useRef(null), [box, setBox] = useState(null), [top, setTop] = useState(0), t0 = useRef(0);
  React.useLayoutEffect(() => { const e = root.current; if (!e) return undefined; const fit = () => { const w = e.clientWidth, h = e.clientHeight; if (w && h) setBox((b) => (b && b.w === w && b.h === h ? b : { w, h })); }; fit(); if (typeof ResizeObserver !== 'function') return undefined; const ob = new ResizeObserver(fit); ob.observe(e); return () => ob.disconnect(); }, []);
  const l = i >= 0 && i < n ? lines[i] : null, end = i >= n;
  // 行に決まりが無い時は、前の行のカットのまま
  const shotAt = (k) => { for (let j = Math.min(k, n - 1); j >= 0; j--) { const x = T[msxHoKey(scene, lines[j].id)]; if (x) return x; } return T.t || Object.values(T)[0]; };
  const shot = i < 0 ? T.t : end ? T[`${part}.res`] || shotAt(n - 1) : shotAt(i), koma = shot.koma || null, picKey = (x) => `${x.at}-${x.pan || ''}`;
  // 場所が替わる時は、前の場所の絵を下に敷いたままにする(切り替わる一瞬に無地が見えない)。コマ割りの後は、最後のコマの場所
  const back = i > 0 ? shotAt(i - 1) : i === 0 ? (q ? T.t : T[T.last]) : null, was = back && back.koma ? { at: back.koma[back.koma.length - 1][0] } : back, under = was && (koma || picKey(was) !== picKey(shot)) ? was : null;
  React.useLayoutEffect(() => { const e = say.current; setTop(e ? e.offsetTop + e.offsetHeight + (l && l.who !== 'narr' ? 14 : 6) : 52); }, [i, box, l && l.t]);
  useEffect(() => { t0.current = performance.now(); if (q ? i >= n - 1 : i >= n) onEnd(); if (i >= 0) return undefined; let ms = 0; const t = setInterval(() => { const up = !!document.querySelector('[data-msx-beta]'); setHold(up); ms = up ? 0 : ms + 100; if (ms >= 1900) setI(0); }, 100); return () => clearInterval(t); }, [i]);
  // これから使う絵を先に読む(カットが替わった瞬間に絵が抜けない)
  useEffect(() => { if (typeof Image !== 'function') return; const at = new Set(); Object.entries(T).forEach(([k, x]) => { if (x && x.at && (q ? /^(narr|mua|atsu|kiki|kyuko|erubin|sorashido|momosuke|dra|t$)/.test(k) : k.startsWith(`${part}.`))) { at.add(x.at); (x.koma || []).forEach((c) => at.add(c[0])); } }); at.forEach((a) => { const im = new Image(); im.src = msxHoSrc(a, s.turn); }); lines.forEach((x) => { if (x.who !== 'narr' && x.e) { const u = msxEnBody(x.who, x.e); if (u) { const im = new Image(); im.src = u; } } }); }, [part]);
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(calm ? [] : i < 0 ? (hold ? [] : [['kiNext', 150]]) : end ? [] : shot.se || [], [i, hold]);
  const next = () => { if (end || (q && i >= n - 1) || performance.now() - t0.current < 120) return; setI(i + 1); };
  const skip = (e) => { e.stopPropagation(); setI(q ? n - 1 : n); };
  const w = box ? box.w : 0, h = box ? box.h : 0, ca = Math.max(90, h - top - 10); // 人物の場所の高さ(吹き出しの下から枠の下まで)
  const size = (v, cap) => Math.min(v * ca, cap), lay = (x, v, cap) => { const H = size(v, cap); return { left: x * w, height: H, bottom: v > 1 ? Math.min(8, ca - H + 8) : 8 }; };
  const face = l && l.who === s.aid && l.e ? l.e : (shot.aid && shot.aid[3]) || 'happy', art = <MscMyMon sp={s.species} colors={run.colors}/>;
  const mon = (pose, st, cls = '') => <div className={`ho-mon ${pose} ${cls}`} style={st}><i className="sd"/><div className="b"><div className="in" style={msxCareStand(s.species)}>{art}</div></div></div>;
  const aid = (ex, act, st, cls = '') => { const u = msxEnBody(s.aid, ex); return u ? <div className={`ho-aid ${act} ${cls}`} style={st} data-msx-ho-face={ex}><i className="sd"/><img src={u} alt="" draggable={false}/></div> : null; };
  const kH = h - top, kLine = (k) => { const y = (kH * k) / 3; return k === 0 ? [5, 5] : k === 3 ? [kH + 2, kH + 2] : k === 1 ? [y + 11, y - 11] : [y - 11, y + 11]; }; // コマの境目の高さ [左, 右]
  const tail = l && l.who !== 'narr' ? Math.max(0.14, Math.min(0.86, l.who === 'mon' ? (shot.mon || [0.7])[0] : (shot.aid || [0.35])[0])) : null;
  return (
    <div ref={root} className={`ho${calm ? ' calm' : ''}${end ? ' end' : ''}${h && h < 330 ? ' sm' : ''}${w && w < 330 ? ' na' : ''}`} onClick={next} data-msx-ho={scene} data-msx-ho-part={part} data-msx-ho-i={i}><style>{MSX_HO_CSS}</style>
      {box ? <>
        {under ? <MsxHoPic key={`u${i}`} at={under.at} turn={s.turn} w={w} h={h} z={under.z} cls="under"/> : null}
        {koma ? null : <MsxHoPic key={picKey(shot)} at={shot.at} turn={s.turn} w={w} h={h} z={shot.z} pan={calm ? null : shot.pan} cls={i < 0 ? 'soft' : ''}/>}
        {koma ? <div className="ho-ks" style={{ top }}>{koma.map(([at, x, pose, ax, ex], k) => { const f = kLine(k), g = kLine(k + 1), hi = Math.min(f[0], f[1]), kh = Math.max(g[0], g[1]) - hi, Y = (v) => `${v - hi}px`; return <div key={k} className={`ho-k k${k}`} style={{ top: hi, height: kh, clipPath: `polygon(0 ${Y(f[0])},100% ${Y(f[1])},100% ${Y(g[1])},0 ${Y(g[0])})` }}><MsxHoPic at={at} turn={s.turn} w={w} h={kh} g={0.8} cls="kp"/>{aid(ex, 'hop', { left: ax * w, height: kh * 1.62, bottom: -kh * 0.74 })}{mon(pose, { left: x * w, height: kh * 0.86, bottom: kh * 0.06 })}</div>; })}
          <svg width={w} height={kH} aria-hidden="true">{[0, 1, 2].map((k) => { const f = kLine(k); return <g key={k} className={`l${k}`}><path d={`M-4 ${f[0]}L${w + 4} ${f[1]}`} stroke="#5a2c10" strokeWidth="9"/><path d={`M-4 ${f[0]}L${w + 4} ${f[1]}`} stroke="#ffd96a" strokeWidth="4.5"/></g>; })}</svg></div> : null}
        {!koma && shot.mon ? <React.Fragment key={`m-${shot.at}-${shot.pan || ''}`}>{mon(shot.mon[2], lay(shot.mon[0], shot.mon[1], w * 0.72), shot.pan ? 'go' : 'in')}</React.Fragment> : null}
        {!koma && shot.aid ? <React.Fragment key={`a-${shot.at}-${shot.pan || ''}`}>{aid(face, shot.aid[2], lay(shot.aid[0], shot.aid[1], shot.aid[1] > 1 ? w * 2.1 : w * 1.5), shot.pan === 'run' ? 'go' : 'in')}</React.Fragment> : null}
        {!koma && shot.pan && !calm ? <div className={`ho-dust ${shot.pan}`} style={{ left: (shot.mon ? shot.mon[0] : 0.4) * w }}><u/><u/><u/><u/></div> : null}
      </> : null}
      {i < 0 && !hold ? <div className="ho-t" data-msx-ho-title><small>{msxAidName(s.aid)}のお話</small>{MSX_HO_WORD[ep] ? <img src={MSX_HO_WORD[ep][0]} style={{ aspectRatio: String(MSX_HO_WORD[ep][1]) }} alt={`第${ep}話`} draggable={false}/> : null}</div> : null}
      {l ? <div ref={say} key={`${part}${i}`} className={`ho-say ${l.who === 'narr' ? 'narr' : ''}`} data-msx-ho-say={l.who}>
        {l.who === 'narr' ? null : <span className="who">{nameOf(l)}</span>}<p>{jaWrap(l.who === 'narr' ? l.t : `「${l.t.replace(/ w$/, '\u00a0w')}」`)}</p>
        {q && i >= n - 1 ? null : <button type="button" className="nx" aria-label="次へ" onClick={(e) => { e.stopPropagation(); next(); }} data-msx-ho-next><i/></button>}
        {tail != null ? <i className="tl" style={{ left: `calc(${tail * 100}% - 9px)` }}/> : null}
      </div> : null}
      {!end && !(q && i >= n - 1) ? <button type="button" className="ho-skip" onClick={skip} data-msx-ho-skip>スキップ ≫</button> : null}
      {!calm && l && shot.fx && typeof MsxEnFx === 'function' ? <MsxEnFx key={`fx${i}`} bursts={shot.fx}/> : null}
    </div>
  );
}
const MSX_HO_CSS = `
.v-scene>.ho{position:absolute;inset:0;overflow:hidden;isolation:isolate;background:#bfe6ff;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none}.v-scene>.ho.end{cursor:default}
.ho-pic{position:absolute;inset:0;overflow:hidden;animation:hoCut .5s cubic-bezier(.3,.8,.4,1) both}.ho-pic>img{position:absolute;max-width:none;transition:width .8s ease-out,height .8s ease-out,left .8s ease-out,top .8s ease-out}
.ho-pic:is(.kp,.under){animation:none}.ho-pic.soft::after{content:'';position:absolute;inset:0;background:radial-gradient(75% 38% at 50% 36%,#4a1030b8,#4a103000),linear-gradient(#2a0a2066,#2a0a2000)}
@keyframes hoCut{from{clip-path:polygon(100% 0,130% 0,130% 100%,100% 100%)}to{clip-path:polygon(-30% 0,130% 0,130% 100%,0 100%)}}
.ho-pic>.pan.run{animation:hoPan 9s cubic-bezier(.2,.5,.4,1) both}.ho-pic>.pan.dash{animation:hoPan 2.6s ease-in-out infinite alternate}@keyframes hoPan{from{transform:none}to{transform:translateX(var(--p,-60px))}}
/* 人物。左右のまん中を left に置く。同じ場所のカットの間は、立つ所と大きさがなめらかに替わる */
.ho-aid{position:absolute;z-index:4;width:0;display:flex;justify-content:center;transition:left .55s ease-out,height .55s ease-out,bottom .55s ease-out;pointer-events:none}.ho-aid img{flex:none;height:100%;width:auto;max-width:none;transform-origin:50% 100%}
.ho-mon{position:absolute;z-index:5;aspect-ratio:1;transform:translateX(-50%);transition:left .55s ease-out,height .55s ease-out,bottom .55s ease-out;pointer-events:none}.ho-mon .b{position:absolute;inset:0;transform-origin:50% 100%}.ho-mon .in{position:absolute}.ho-mon .in :is(img,canvas){position:absolute;left:0;bottom:0;width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%}
.ho .sd{position:absolute;left:12%;right:12%;bottom:-3%;height:8%;border-radius:50%;background:radial-gradient(closest-side,#0008,#0000)}.ho-aid .sd{left:-52px;right:-52px;height:26px;bottom:-12px}
.ho-aid.in{animation:hoInL .5s cubic-bezier(.2,.9,.3,1.15) .12s both}.ho-mon.in{animation:hoInR .5s cubic-bezier(.2,.9,.3,1.15) .24s both}.ho-aid.go{animation:hoGoA 1.1s cubic-bezier(.2,.6,.4,1) both}.ho-mon.go{animation:hoGoM 1.1s cubic-bezier(.2,.6,.4,1) .06s both}
@keyframes hoInL{from{opacity:0;transform:translateX(-90px)}to{opacity:1;transform:none}}@keyframes hoInR{from{opacity:0;transform:translateX(20%)}to{opacity:1;transform:translateX(-50%)}}@keyframes hoGoA{from{transform:translateX(-440px)}to{transform:none}}@keyframes hoGoM{from{transform:translateX(calc(-50% - 440px))}to{transform:translateX(-50%)}}
.ho-aid.run img{animation:hoRunA .5s ease-in-out infinite}.ho-mon.run .b{animation:hoRunM .5s ease-in-out .12s infinite}@keyframes hoRunA{0%,100%{transform:rotate(7deg)}50%{transform:translateY(-6%) rotate(4deg)}}@keyframes hoRunM{0%,100%{transform:rotate(9deg) scale(1.07,.92)}50%{transform:translateY(-15%) rotate(5deg) scale(.95,1.06)}}
.ho-aid.pop img{animation:hoPop .6s cubic-bezier(.3,1.4,.5,1) .15s both,hoSway 2.8s ease-in-out .8s infinite}@keyframes hoPop{from{transform:scale(.86)}to{transform:none}}.ho-aid.sway img{animation:hoSway 3s ease-in-out infinite}@keyframes hoSway{0%,100%{transform:rotate(-1.4deg)}50%{transform:rotate(1.6deg) translateY(-.6%)}}
.ho-aid.hop img{animation:hoHop 1.3s ease-in-out infinite}@keyframes hoHop{0%,50%,100%{transform:none}16%{transform:translateY(-6%) rotate(-2deg)}34%{transform:none}}.ho-aid.giggle img{animation:hoGig .9s ease-in-out infinite}@keyframes hoGig{0%,60%,100%{transform:none}12%,36%{transform:translateY(-1.6%) rotate(-1.4deg)}24%,48%{transform:translateY(0) rotate(1.2deg)}}
.ho-aid.wink img{animation:hoWink .7s cubic-bezier(.3,1.4,.5,1) .1s both,hoSway 2.8s ease-in-out .9s infinite}@keyframes hoWink{0%{transform:rotate(-6deg) scale(.94)}55%{transform:rotate(4deg) scale(1.03)}100%{transform:none}}
.ho-mon.joy .b{animation:hoJoy 1.15s ease-in-out .2s infinite}@keyframes hoJoy{0%,100%{transform:none}14%{transform:scale(1.07,.9)}36%{transform:translateY(-14%) scale(.96,1.05)}58%{transform:scale(1.05,.94)}70%{transform:none}}
.ho-mon.look .b{animation:hoLook 3.2s ease-in-out infinite}@keyframes hoLook{0%,16%,100%{transform:none}26%,42%{transform:rotate(-8deg) translateX(-3%)}56%,78%{transform:rotate(8deg) translateX(3%)}}
.ho-mon.drool .b{animation:hoDro 1s ease-in-out infinite}@keyframes hoDro{0%,100%{transform:none}50%{transform:translate(6%,-4%) rotate(6deg)}}
.ho-mon.glue .b{animation:hoGlue 1.5s ease-in-out infinite}@keyframes hoGlue{0%,100%{transform:rotate(-7deg) translateX(-4%)}20%{transform:rotate(-9deg) translateX(-7%) scale(1.03,.97)}40%{transform:rotate(-7deg) translateX(-4%)}55%{transform:translateY(-7%) rotate(-5deg)}70%{transform:rotate(-7deg) scale(1.05,.94)}}
/* 走る時の土けむり */
.ho-dust{position:absolute;z-index:2;bottom:8px;width:0;height:0}.ho-dust u{position:absolute;left:-60px;bottom:0;width:34px;height:34px;border-radius:50%;background:radial-gradient(closest-side,#fff8e6,#fff8e600);opacity:0;animation:hoDust .8s ease-out infinite}.ho-dust u:nth-child(2){left:-20px;animation-delay:.2s}.ho-dust u:nth-child(3){left:-84px;animation-delay:.4s}.ho-dust u:nth-child(4){left:20px;animation-delay:.6s}@keyframes hoDust{0%{opacity:.95;transform:scale(.4)}100%{opacity:0;transform:translate(-64px,-20px) scale(1.8)}}
/* 3つの場所のコマ割り */
.ho-ks{position:absolute;left:0;right:0;bottom:0;z-index:4}.ho-k{position:absolute;left:0;right:0;overflow:hidden;animation:hoKL .42s cubic-bezier(.2,.9,.3,1.06) both}.ho-k.k1{animation-name:hoKR;animation-delay:.56s}.ho-k.k2{animation-delay:1.12s}
.ho-ks>svg{position:absolute;left:0;top:0;z-index:6;overflow:visible}.ho-ks>svg g{animation:hoLn .3s ease-out .1s both}.ho-ks>svg .l1{animation-delay:.66s}.ho-ks>svg .l2{animation-delay:1.22s}@keyframes hoLn{from{opacity:0;transform:translateX(-60%)}to{opacity:1;transform:none}}
@keyframes hoKL{from{transform:translateX(-105%)}to{transform:none}}@keyframes hoKR{from{transform:translateX(105%)}to{transform:none}}
/* 吹き出し: 上の空に出す。しっぽが話す人を指す。地の文はしっぽも名札も無い */
.ho-say{position:absolute;z-index:7;left:8px;right:8px;top:62px;box-sizing:border-box;padding:12px 30px 11px 16px;border:1px solid;border-image:var(--k-talk) 34 fill/12px stretch;color:#2f1a0c;filter:drop-shadow(0 3px 3px #0007);animation:hoSay .3s cubic-bezier(.3,1.3,.5,1) both}.ho-say p{margin:0;font-size:15.5px;font-weight:900;line-height:1.5;word-break:keep-all;word-break:auto-phrase;overflow-wrap:anywhere;line-break:strict;text-wrap:pretty}.ho-say.narr p{font-weight:800;color:#5a3313}
@keyframes hoSay{from{opacity:0;transform:translateY(8px) scale(.96)}to{opacity:1;transform:none}}
.ho-say .who{position:absolute;left:14px;top:-11px;padding:1px 12px;border-radius:8px;background:#b8330f;box-shadow:0 0 0 1.5px #ffd96a;color:#fff;font-size:12px;font-weight:900;line-height:1.5}.ho-say .tl{position:absolute;bottom:-11px;width:18px;height:13px;background:#8a5a24;clip-path:polygon(0 0,100% 0,42% 100%)}.ho-say .tl::after{content:'';position:absolute;left:2.5px;right:2.5px;top:-2px;height:11px;background:#fff3d6;clip-path:polygon(0 0,100% 0,42% 100%)}
.msx .ho-say .nx{position:absolute;right:0;bottom:0;width:44px;height:44px;padding:0;border:0;background:none;box-shadow:none}.ho-say .nx i{position:absolute;right:13px;bottom:12px;width:14px;height:11px;background:#c8431a;clip-path:polygon(0 0,100% 0,50% 100%);animation:hoNx .8s ease-in-out infinite}@keyframes hoNx{50%{transform:translateY(4px)}}
.msx .ho-skip{position:absolute;z-index:8;right:4px;top:4px;min-height:44px;padding:0 13px;border:1px solid;border-image:var(--k-foot) 40 fill/10px stretch;border-radius:0;background:none;box-shadow:none;color:var(--kc-foot,#ffe6ac);font-size:12px;font-weight:900}
/* 話の題字 */
.ho-t{position:absolute;z-index:6;left:0;right:0;top:22%;display:flex;flex-direction:column;align-items:center;gap:6px;pointer-events:none}.ho-t small{font-size:21px;font-weight:900;color:#fff;-webkit-text-stroke:6px #b02a4e;paint-order:stroke fill;animation:hoSay .45s ease-out .1s both}.ho-t img{width:min(76%,300px);height:auto;animation:enWord .55s cubic-bezier(.3,.9,.4,1) .3s both}
.ho.na .ho-say p{font-size:14px;line-height:1.45}.ho.na .ho-say{padding:10px 26px 9px 13px}
/* 低い枠(幅320で選ぶ札が出ている時など): 見出しをしまい、吹き出しを上へ寄せて人物の場所を空ける */
.ho.sm .ho-say{top:14px}.v-scene>.ho.sm:not(.end)~.v-ev-h{display:none}
.ho.calm *{animation:none!important;transition:none!important}
@media (prefers-reduced-motion:reduce){.ho *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
