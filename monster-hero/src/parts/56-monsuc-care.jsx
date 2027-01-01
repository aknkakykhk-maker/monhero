// ===== モンヒロサクセスの「休む・遊ぶ・通院」の場面(2026-12-31。3つとも同じ庭に立つだけだったので、場所と道具と助手のいる場面に分ける) =====
//   休む … 寝床で布団を頭までかぶって眠る → 朝になって起きる(がっつり休めた時だけ、眠る前に湯あがりの縁側)/ 遊ぶ … 遊び場でボール遊び(月で2種類)/ 通院 … 診療所で胸の音を聞き、薬を飲む
//   場所と小物の絵は images/success/season(社長が選んだ絵 r1226-707)。朝の寝床と布団の切り抜きは tools/success/care-art/make.py が寝床の絵から作る
//   モンスターの絵は目が開いたままなので、眠っている間は目(MSX_CARE_HEAD)が必ず布団の中に入るように置く。絵そのものは描き直さない
//   見せるだけ。回復の計算・保存には触らない。場面を押すと、途中を飛ばして最後の姿になる。動きを減らす設定では、最後の姿だけを出す
const MSX_CARE_PIC = Object.freeze({
  // [絵, fx, fy]。fx・fy … 切り取る時に真ん中へ来る所(0〜1)
  rest: { tate: ['images/success/season/places/rest-tate.webp', 0.5, 0.41], yoko: ['images/success/season/places/rest-yoko.webp', 0.44, 0.62] },
  asa: { tate: ['images/success/season/places/rest-asa-tate.webp', 0.5, 0.41], yoko: ['images/success/season/places/rest-asa-yoko.webp', 0.44, 0.62] },
  play: { tate: ['images/success/season/places/play-tate.webp', 0.5, 0.4], yoko: ['images/success/season/places/play-yoko.webp', 0.62, 0.6] },
  clinic: { tate: ['images/success/season/places/clinic-tate.webp', 0.5, 0.42], yoko: ['images/success/season/places/clinic-yoko.webp', 0.42, 0.7] },
  bath: { tate: ['images/success/season/places/bath-tate.webp', 0.5, 0.41], yoko: ['images/success/season/places/bath-yoko.webp', 0.6, 0.7] },
});
// 寝床(数字は絵の幅・高さに対する %)。qu … 布団の切り抜きの 左・上・幅 / eye … 目のすぐ上の線を置く所(布団のふち)/ rot … 寝かせる向き / face … 顔の大きさ / cut … 頭が見えてよい所(ここから外の手や体は出さない)/ zz … 寝息の出る所 / cam … 寝ている間の寄り [倍率, 横, 縦]
const MSX_CARE_BED = Object.freeze({
  tate: { q: 'images/success/season/places/rest-futon-tate.webp', qu: [5.299, 36.651, 66.581], eye: [20.3, 39.7], rot: -28, face: 27, cut: 'polygon(0 24%,30% 24%,30% 41%,8% 45%,0 45%)', zz: [15, 33.6], cam: [1.28, 0.42, 0.42] },
  yoko: { q: 'images/success/season/places/rest-futon-yoko.webp', qu: [12.322, 40.342, 41.825], eye: [51.5, 47.1], rot: 28, face: 11.5, cut: 'polygon(42% 20%,64% 20%,64% 54%,52% 54%,42% 47%)', zz: [52, 34], cam: [1.4, 0.42, 0.5] },
});
const MSX_CARE_PROP = Object.freeze({ beach: 'images/success/season/props/play-ball-beach.webp', star: 'images/success/season/props/play-ball-star.webp', scope: 'images/success/season/props/clinic-stethoscope.webp', med: 'images/success/season/props/clinic-medicine.webp' });
const msxCareOn = (o) => !!o && ['rest', 'play', 'clinic'].includes(o.kind) && typeof MsxEnAid === 'function';
// 通院の題(2回目は必ず治るので、治らなかった時は「あと少し」)
const msxCareClinicWord = (o) => ((o.cured || []).length ? '元気になった!' : 'あと少し…');
// 場面の順番: [名前, 続く長さ ms]。最後の after は終わらない
const msxCareSteps = (o) => (o.kind === 'rest' ? [...(o.rest === 'great' ? [['bath', 1900]] : []), ['night', 2300], ['after', 0]] : o.kind === 'clinic' ? [['scope', 1500], ['med', 1300], ['after', 0]] : [['after', 0]]);
// 眠る姿の頭: [横の真ん中, 目のすぐ上の線の高さ, 頭の幅](絵の一辺に対する割合)。表に無い種族は、顔の表(BEAT_QUEST_EX_FACE)から出す
const MSX_CARE_HEAD = Object.freeze({ Mocchi: [0.48, 0.17, 0.5], Suezo: [0.5, 0.31, 0.5], Golem: [0.49, 0.135, 0.2], Tiger: [0.4, 0.255, 0.46], Pixie: [0.49, 0.225, 0.25], Ark: [0.5, 0.385, 0.42], Eiki: [0.5, 0.12, 0.25], Plant: [0.5, 0.3, 0.4], Oboro: [0.53, 0.27, 0.42], Iblis: [0.47, 0.36, 0.5], Zan: [0.5, 0.2, 0.36], Mitarashi: [0.5, 0.215, 0.5] });
const msxCareHead = (sp) => { const h = MSX_CARE_HEAD[sp]; if (h) return h; const f = (typeof BEAT_QUEST_EX_FACE !== 'undefined' && BEAT_QUEST_EX_FACE[sp]) || [0.5, 0.24, 0.5]; return [f[0], f[1] - f[2] * 0.14, f[2]]; };
// 立ち姿: 絵の下の空き(足が影から浮かないように下げる)と、まわりの空きが大きい種族の大きさの直し
const MSX_CARE_BIG = Object.freeze({ Ark: 1.35, Suezo: 1.22, Iblis: 1.18, Plant: 1.15, Tiger: 1.12 });
const msxCareGap = (sp) => { const T = typeof BEAT_QUEST_FOOT_GAP !== 'undefined' ? BEAT_QUEST_FOOT_GAP.FOE : {}; return Object.prototype.hasOwnProperty.call(T, sp) ? T[sp] : 0.045; };
const MSX_CARE_TOP = Object.freeze({ Suezo: 0.223, Ark: 0.207, Tiger: 0.145, Plant: 0.141, Pixie: 0.137, Oboro: 0.086, Mitarashi: 0.07, Mocchi: 0.051, Golem: 0.051 }); // 絵の上の空き(無い種族は 0.03)。ボールが当たる頭の高さを出す
const msxCareTall = (sp, tall) => 5 + tall * (MSX_CARE_BIG[sp] || 1) * (1 - (MSX_CARE_TOP[sp] ?? 0.03) - msxCareGap(sp)); // 頭のてっぺんの高さ(場面の高さの %)
const msxCareStand = (sp) => { const z = MSX_CARE_BIG[sp] || 1, g = msxCareGap(sp) * z, q = (v) => `${(v * 100).toFixed(1)}%`; return { top: q(1 - z + g), bottom: q(-g), left: q((1 - z) / 2), right: q((1 - z) / 2) }; };
const msxCareWide = (b) => b.w / b.h > 1.3; // 横の絵を使う形(幅320の低い枠など)
// 休む・遊ぶ・通院を選んでいる間に、場面の絵を読んでおく(押した瞬間に背景が抜けない)。背の低い画面は横の絵になることがあるので両方
const MSX_CARE_WARM = new Map();
const msxCareWarm = (kind) => { const ks = { rest: ['bath', 'rest', 'asa'], play: ['play'], clinic: ['clinic'] }[kind]; if (!ks || typeof Image !== 'function') return; const ways = window.innerHeight < 700 ? ['tate', 'yoko'] : ['tate']; [...ks.flatMap((k) => ways.map((w) => MSX_CARE_PIC[k][w][0])), ...(kind === 'rest' ? ways.map((w) => MSX_CARE_BED[w].q) : kind === 'play' ? [MSX_CARE_PROP.beach, MSX_CARE_PROP.star] : [MSX_CARE_PROP.scope, MSX_CARE_PROP.med])].forEach((u) => { if (MSX_CARE_WARM.has(u)) return; const i = new Image(); i.src = u; MSX_CARE_WARM.set(u, i); }); };
// 絵を枠いっぱいに敷く(縦長・ましかくは縦の絵、横に広い時は横の絵)。中の物は絵に対する % で置くので、画面の大きさが変わっても寝床からずれない
function MsxCarePic({ k, box, cls = '', near = false, mid = 0, own = null, children }) { // mid … 見せたい所を置く高さ(px)。書かなければ枠の真ん中 / own … 表に無い絵 [絵, fx, fy, 寄り, 縦横の比]
  if (!box) return null;
  const yoko = msxCareWide(box), [src, x0, y0, z0 = 1, r0] = own || MSX_CARE_PIC[k][yoko ? 'yoko' : 'tate'], [zoom, fx, fy] = near ? MSX_CARE_BED[yoko ? 'yoko' : 'tate'].cam : [z0, x0, y0], r = r0 || (yoko ? 2532 / 1170 : 1170 / 2532);
  const w = Math.max(box.w, box.h * r) * zoom, h = w / r, at = (v, f, b, m) => Math.max(b - v, Math.min(0, (m || b / 2) - v * f));
  return <div className={`pic ${cls}`} data-msx-care-pic={k} style={{ left: at(w, fx, box.w), top: at(h, fy, box.h, mid), width: w, height: h }}><img className="pi" src={src} alt="" draggable={false}/>{children ? children(yoko ? 'yoko' : 'tate', w, h) : null}</div>;
}
// 眠る姿: 目の所を布団の中に置き、頭の先だけを枕に出す(寝床の絵の中に置く)。quiet … 寝息の Z を出さない
function MsxCareSleeper({ sp, art, way, w, h, quiet, head }) {
  const b = MSX_CARE_BED[way], f = head || msxCareHead(sp), px = (w * b.face) / 100, z = Math.max(px * 0.9, Math.min(px * 4.4, px / f[2])), x = (w * b.eye[0]) / 100, y = (h * b.eye[1]) / 100;
  return <>
    <div className="zz" style={{ clipPath: b.cut, transformOrigin: `${b.eye[0]}% ${b.eye[1]}%` }}><div style={{ left: x - z * f[0], top: y - z * f[1], width: z, height: z, transformOrigin: `${f[0] * 100}% ${f[1] * 100}%`, transform: `rotate(${b.rot}deg)` }}>{art}</div></div>
    <img className="qu" src={b.q} alt="" style={{ left: `${b.qu[0]}%`, top: `${b.qu[1]}%`, width: `${b.qu[2]}%` }}/>
    {quiet ? null : <div className="zs" style={{ left: `${b.zz[0]}%`, top: `${b.zz[1]}%` }}><b className="z a">Z</b><b className="z b">Z</b><b className="z c">Z</b></div>}
  </>;
}
// 助手(ax・寝床の横は rx)とモンスター(mx・助手が右の時は ux)の立つ所(px)。横に広い画面でも離れすぎない
const msxCarePos = (box, sp, low) => ({ '--hy': msxCareTall(sp, low ? 62 : 52).toFixed(1), '--u': `${box.h / 100}px`, '--ax': `${Math.max(box.w * 0.23, box.w / 2 - box.h * 0.55)}px`, '--mx': `${Math.min(box.w * 0.69, box.w / 2 + box.h * 0.38)}px`, '--rx': `${Math.min(box.w * 0.81, box.w / 2 + box.h * 0.5)}px`, '--ux': `${Math.max(box.w * 0.36, box.w / 2 - box.h * 0.2)}px` });
function MsxCareScene({ run, o, onShown, jump = false }) { // jump … 結果の場面へ飛ぶ / onShown … 結果の場面(題字の出る所)になった時に1回呼ぶ
  const s = run.s, k = o.kind, calm = typeof msxFxCalm === 'function' && msxFxCalm(), steps = msxCareSteps(o), [at, setAt] = useState(calm ? steps.length - 1 : 0), step = steps[at][0], on = step === 'after';
  useEffect(() => { if (on && onShown) onShown(); }, [on]);
  useEffect(() => { if (jump) setAt(steps.length - 1); }, [jump]);
  const root = useRef(null), [box, setBox] = useState(null);
  React.useLayoutEffect(() => { const e = root.current; if (!e) return undefined; const fit = () => { const w = e.clientWidth, h = e.clientHeight; if (w && h) setBox((b) => (b && b.w === w && b.h === h ? b : { w, h })); }; fit(); if (typeof ResizeObserver !== 'function') return undefined; const ob = new ResizeObserver(fit); ob.observe(e); return () => ob.disconnect(); }, []);
  useEffect(() => { if (on) return undefined; const t = setTimeout(() => setAt((n) => Math.min(n + 1, steps.length - 1)), steps[at][1]); return () => clearTimeout(t); }, [at]);
  useEffect(() => { msxCareWarm(k); }, []); // 次の場面の絵を、先に読んでおく
  const poor = k === 'rest' && o.rest === 'poor', great = k === 'rest' && o.rest === 'great', cured = k === 'clinic' && (o.cured || []).length > 0, star = k === 'play' && Number(s.turn) % 2 === 1;
  const art = <MscMyMon sp={s.species} colors={run.colors}/>;
  const mon = (pose, cls = '') => <div className={`en-mon ${pose} ${cls}`}><i className="sd"/><div className="b" style={msxCareStand(s.species)}>{art}</div>{pose === 'tired' ? <><u className="swt a"/><u className="swt b"/></> : null}</div>;
  const sleep = (way, w, h) => <MsxCareSleeper sp={s.species} art={art} way={way} w={w} h={h} quiet={poor}/>;
  const low = !!box && msxCareWide(box), pos = box ? msxCarePos(box, s.species, low) : undefined;
  return (
    <div ref={root} className={`care ${k} s-${step} ${on ? 'on' : 'pre'}${calm ? ' calm' : ''}${poor ? ' poor' : ''}${star ? ' star' : ''}${low ? ' low' : ''}`} style={pos} data-msx-care={k} data-msx-care-step={step} onClick={on ? undefined : () => setAt(steps.length - 1)}><style>{MSX_EN_CSS}{MSX_CARE_CSS}</style>
      {k === 'rest' ? <>
        {step === 'bath' ? <><MsxCarePic k="bath" box={box} cls="far"/><MsxEnAid aid={s.aid} face="happy"/>{mon('yu')}<i className="stm a"/><i className="stm b"/><i className="stm c"/></> : <>
          {on && calm ? null : <MsxCarePic k="rest" box={box} cls="nt" near>{sleep}</MsxCarePic>}
          <MsxCarePic k="asa" box={box} cls="asa"/>
          {on ? <i className="sun"/> : <i className="dk"/>}
          <MsxEnAid key={on ? 'd' : 'n'} aid={s.aid} face={!on ? 'normal' : poor ? 'troubled' : great ? 'excited' : 'happy'} how={on && great ? 'hop' : 'stand'}/>
          {on ? mon(poor ? 'tired' : 'joy', 'up') : null}
        </>}
        {step === 'night' ? <MsxCarePic k="bath" box={great ? box : null} cls="out"/> : null}
      </> : null}
      {k === 'play' ? <><MsxCarePic k="play" box={box}/><MsxEnAid aid={s.aid} face="excited" how="hop"/>{mon('joy')}<i className="bs"/><div className="bx" aria-hidden="true"><div className="by"><img src={star ? MSX_CARE_PROP.star : MSX_CARE_PROP.beach} alt=""/></div></div></> : null}
      {k === 'clinic' ? <><MsxCarePic k="clinic" box={box}/><MsxEnAid key={on ? 'd' : 'n'} aid={s.aid} face={!on ? 'normal' : cured ? 'happy' : 'troubled'} how="stand"/>{mon(!on ? 'tired' : cured ? 'joy' : 'calm')}
        {step === 'scope' ? <><i className="ring a"/><i className="ring b"/><img className="scope" src={MSX_CARE_PROP.scope} alt=""/></> : null}{step === 'med' ? <img className="med" src={MSX_CARE_PROP.med} alt=""/> : null}</> : null}
      {on && !calm && ((k === 'rest' && !poor) || cured) && typeof MsxEnFx === 'function' ? <MsxEnFx bursts={[[0, 'spark', k === 'rest' ? 0.42 : 0.66, 0.55, great ? 64 : 40]]}/> : null}
    </div>
  );
}
const MSX_CARE_CSS = `
.v-scene>.care{background:#2a1c14;position:absolute;inset:0;overflow:hidden;isolation:isolate}.v-scene>.care.pre~.v-stamp{display:none}
/* 途中の場面の間: 場所だけ取っておき、結果の文と数は見せない */
.msx-care-hide{opacity:0;pointer-events:none}.v-log[data-msx-care-wait]{position:relative;color:transparent!important}.v-log[data-msx-care-wait]>*{opacity:0}.v-log[data-msx-care-wait]::after{content:attr(data-msx-care-wait);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#4a2f1c;font-weight:900;font-size:14px}
.care .pic{position:absolute}.care .pic .pi{position:absolute;inset:0;width:100%;height:100%;display:block}
.care::after{content:'';position:absolute;left:0;right:0;top:0;height:34%;background:linear-gradient(#0b071690,#0b071600);z-index:1;pointer-events:none}
.care .en-aid{left:var(--ax);bottom:5%;height:72%;width:0;display:flex;justify-content:center}.care .en-aid img{flex:none}.care .en-aid .sd{left:calc(var(--u,3.7px)*-14);right:calc(var(--u,3.7px)*-14)}.care .en-aid.hop img{animation:enHop 1.5s ease-in-out .2s infinite}
.care .en-mon .swt.a{left:20%;top:16%}.care .en-mon .swt.b{display:none}.care .en-mon{left:var(--mx);bottom:5%;height:52%}
/* 幅320など、低い枠 */
.care.low .en-mon{height:62%}.care.rest.low .en-aid,.care.low .en-aid{height:71%}.care.rest.low.s-night .en-aid{left:88%}.v-scene>.care.low~.v-stamp{font-size:20px!important;top:3%;transform:rotate(-2deg)}
/* 休む: 夜(布団の中)→ 朝 */
.care.rest .en-aid{left:var(--rx);bottom:3%;height:70%}.care .asa{opacity:0;transition:opacity .9s ease-in-out}.care.on .asa{opacity:1}
.care .zz{position:absolute;inset:0;animation:caBr 2.8s ease-in-out infinite}.care .zz>div{position:absolute}.care .zz :is(img,canvas){position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%}
.care .qu{position:absolute;height:auto;transform-origin:50% 100%;animation:caBr 2.8s ease-in-out .12s infinite}@keyframes caBr{0%,100%{transform:none}50%{transform:scale(1.012,1.045)}}.care .zz{animation-name:caBz}@keyframes caBz{0%,100%{transform:none}50%{transform:translateY(-.35%)}}
.care.poor .qu,.care.poor .zz{animation:caToss 1.15s ease-in-out infinite}.care.poor .zz{animation-name:caTurn}@keyframes caTurn{0%,100%{transform:none}30%{transform:rotate(-7deg)}70%{transform:rotate(6deg)}}@keyframes caToss{0%,100%{transform:none}22%{transform:rotate(-1.6deg) scale(1.02,1.05)}48%{transform:translateX(1.4%)}72%{transform:rotate(1.4deg) scale(1.01,1.06)}}
.care .dk{position:absolute;inset:0;z-index:4;pointer-events:none;background:linear-gradient(#060e3a90,#060e3a60 45%,#060e3a90);animation:caDk .5s ease-out both}@keyframes caDk{from{opacity:0}to{opacity:1}}
.care .sun{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(200deg,#fff3c0a0,#fff3c000 55%);animation:caSun 2.4s ease-out both}@keyframes caSun{0%{opacity:0}35%{opacity:1}100%{opacity:.35}}
.care .zs{position:absolute;z-index:5;width:0;height:0}.care.on .zs{display:none}.care .z{position:absolute;left:0;top:0;font:900 max(12px,calc(var(--u,3.7px)*7))/1 "Arial Black",sans-serif;font-style:italic;color:#fff;-webkit-text-stroke:5px #3a2a7a;paint-order:stroke fill;animation:caZ 2.4s ease-out .3s infinite;opacity:0}.care .z.b{animation-delay:1.1s;font-size:max(15px,calc(var(--u,3.7px)*9))}.care .z.c{animation-delay:1.9s;font-size:max(10px,calc(var(--u,3.7px)*5.5))}@keyframes caZ{0%{opacity:0;transform:translate(0,20px) scale(.5)}25%{opacity:1}100%{opacity:0;transform:translate(34px,-46px) scale(1.15)}}
.care .en-mon.up{left:var(--ux);bottom:2%;animation:caUp .55s cubic-bezier(.3,1.3,.5,1) .25s both}@keyframes caUp{from{opacity:0;transform:translateX(-62%) translateY(-34%) scale(.72)}to{opacity:1;transform:translateX(-50%)}}
/* 湯あがり(がっつり休めた時だけ) */
.care.s-bath .en-mon{left:var(--ux);bottom:4%;height:58%}.care .en-mon.yu .b{animation:caYu 1.9s ease-in-out infinite}@keyframes caYu{0%,100%{transform:none}50%{transform:scale(1.03,.97)}}
.care .stm{position:absolute;z-index:4;bottom:46%;width:calc(var(--u,3.7px)*14);aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,#ffffffc8,#ffffff00);opacity:0;animation:caStm 1.8s ease-out infinite}.care .stm.a{left:calc(var(--ux) - var(--u,3.7px)*20)}.care .stm.b{left:calc(var(--ux) - var(--u,3.7px)*6);animation-delay:.55s}.care .stm.c{left:calc(var(--ux) + var(--u,3.7px)*7);animation-delay:1.05s}@keyframes caStm{0%{opacity:0;transform:scale(.6)}30%{opacity:.95}100%{opacity:0;transform:translateY(-150%) scale(1.9)}}
.care .pic.out{z-index:6;pointer-events:none;animation:caOut .5s ease-in both}@keyframes caOut{to{opacity:0;visibility:hidden}}
/* 遊ぶ: 横の動き(bx)と上下(by)を分ける。球は上の題字の下を通す(場面の高さの76%より上へ出さない)。1往復 2.4 秒。モンスターは球が届く時に頭で返す */
.care.play .en-mon .b{animation:caHead 2.4s ease-in-out infinite}@keyframes caHead{0%,34%{transform:none}40%{transform:scale(1.07,.9)}50%{transform:translateY(-3%) scale(.98,1.03)}60%{transform:scale(1.05,.94)}68%,100%{transform:none}}
.care.play .en-aid img{animation:caToss2 2.4s ease-in-out infinite!important;transform-origin:50% 100%}@keyframes caToss2{0%,100%{transform:translateY(-5%) rotate(3deg)}12%,84%{transform:none}92%{transform:scale(1.02,.97)}}
.care .bx{position:absolute;z-index:4;left:calc(var(--ax) + var(--u,3.7px)*9);width:calc(var(--mx) - var(--ax) - var(--u,3.7px)*9);bottom:50%;--dy:calc(var(--u,3.7px)*(51 - var(--hy,50)));height:0;animation:caX 2.4s linear infinite}@keyframes caX{0%,100%{transform:none}50%{transform:translate(100%,var(--dy,0px))}}
.care .by{position:absolute;left:0;bottom:0;width:calc(var(--u,3.7px)*15);height:calc(var(--u,3.7px)*15);margin-left:calc(var(--u,3.7px)*-7.5);animation:caY 1.2s cubic-bezier(.2,.65,.45,1) infinite}.care .by img{display:block;width:100%;height:100%;animation:enSpin 2.1s linear infinite}@keyframes caY{0%{transform:scale(1.08,.9);animation-timing-function:cubic-bezier(.15,.6,.5,1)}50%{transform:translateY(calc(var(--u,3.7px)*-9));animation-timing-function:cubic-bezier(.5,0,.85,.4)}100%{transform:scale(1.08,.9)}}
.care .bs{position:absolute;z-index:2;left:calc(var(--ax) + var(--u,3.7px)*9);width:calc(var(--mx) - var(--ax) - var(--u,3.7px)*9);bottom:4%;height:0;animation:caX 2.4s linear infinite}.care .bs::before{content:'';position:absolute;left:-14%;width:28%;height:calc(var(--u,3.7px)*3.4);border-radius:50%;background:radial-gradient(closest-side,#0007,#0000)}
.care.low .by{width:calc(var(--u,3.7px)*12);height:calc(var(--u,3.7px)*12);margin-left:calc(var(--u,3.7px)*-6)}
/* 星の球は、モンスターが高く跳んで取り、頭の上にのせてから投げ返す */
.care.star .bx,.care.star .bs{animation-name:caX2;animation-duration:3.4s}@keyframes caX2{0%{transform:none}32%,64%{transform:translate(100%,var(--dy,0px))}96%,100%{transform:none}}
.care.star .by{animation:caY2 3.4s linear infinite}.care.star .by img{animation:none}@keyframes caY2{0%{transform:none;animation-timing-function:ease-out}20%{transform:translateY(calc(var(--u,3.7px)*-10));animation-timing-function:ease-in}32%{transform:translateY(calc(var(--u,3.7px)*-6));animation-timing-function:ease-in}42%{transform:none}50%{transform:translateY(calc(var(--u,3.7px)*-3))}56%,62%{transform:none;animation-timing-function:ease-out}80%{transform:translateY(calc(var(--u,3.7px)*-9));animation-timing-function:ease-in}96%,100%{transform:none}}
.care.star .en-mon .b{animation:caGet 3.4s ease-in-out infinite}@keyframes caGet{0%,18%{transform:none}23%{transform:scale(1.08,.88);animation-timing-function:ease-out}32%{transform:translateY(-12%) scale(.96,1.05);animation-timing-function:ease-in}42%{transform:scale(1.07,.92)}50%{transform:translateY(-6%)}56%{transform:none}60%{transform:scale(1.06,.92)}66%{transform:scale(.97,1.05)}72%,100%{transform:none}}
.care.star.play .en-aid img{animation-duration:3.4s!important}
/* 通院: 胸の音 → 薬 → 元気 */
.care .scope{position:absolute;z-index:5;left:calc(var(--mx) - var(--u,3.7px)*17);bottom:9%;width:calc(var(--u,3.7px)*18);animation:caSc 1.5s ease-in-out both}@keyframes caSc{0%{opacity:0;transform:translateX(-120%) rotate(-14deg)}26%{opacity:1;transform:none}44%{transform:scale(1.07)}54%{transform:none}72%{transform:scale(1.07)}82%,100%{opacity:1;transform:none}}
.care .ring{position:absolute;z-index:4;left:calc(var(--mx) - var(--u,3.7px)*8);bottom:9%;width:calc(var(--u,3.7px)*16);aspect-ratio:1;border-radius:50%;border:3px solid #ff7d9c;opacity:0;animation:caRing .62s ease-out .5s both}.care .ring.b{animation-delay:.95s}@keyframes caRing{0%{opacity:.95;transform:scale(.4)}100%{opacity:0;transform:scale(1.9)}}
.care .med{position:absolute;z-index:5;left:calc(var(--mx) - var(--u,3.7px)*30);bottom:calc(var(--u,3.7px)*(var(--hy,50) - 7));width:calc(var(--u,3.7px)*16);animation:caMed 1.3s cubic-bezier(.4,0,.5,1) both}@keyframes caMed{0%{opacity:0;transform:translateY(24%) scale(.6)}20%{opacity:1;transform:none}45%{transform:translate(20%,-14%)}72%,86%{opacity:1;transform:translate(48%,-20%) rotate(66deg)}100%{opacity:0;transform:translate(48%,-10%) rotate(66deg) scale(.8)}}
.care .en-mon.calm .b{animation:caYu 2.4s ease-in-out infinite}
.care.calm *{animation:none!important;transition:none!important}.care.calm .bx{transform:translateX(50%)}.care.calm .bs{transform:translateX(50%)}
@media (prefers-reduced-motion:reduce){.care *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
