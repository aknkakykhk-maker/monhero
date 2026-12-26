// ===== 遠征の画面(2026-12-24 社長 r1223-220〜224・396「この流れで作る」) =====
// 力だめしの案内 → 速さ → 出発 / 受け取り → 絆を分ける → 演出 → 旅の記録。計算と保存は 45-expedition-core.jsx、つなぎは 60-app.jsx
// 画面の名前は EXPEDITION(ホームの札から開く)。出るモンスターは遠征の編成(45-expedition-team.jsx)の勇者モンと供モン(名前・染色・絵の変化つき)
const EXPEDITION_BG = 'images/story-bg/bq_op_01_field.jpg';
const EXPEDITION_ITEM = Object.freeze({ xp: 'images/home-refresh/items/breederXp.webp', gold: 'images/home-refresh/items/diamond_300.webp', psyche: 'images/home-refresh/items/rainbow_psyche.webp', shard: 'images/home-refresh/items/hero_proof_shard.webp',
  bond: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M20 35C6 25 4 18 4 13a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 5-2 12-16 22z" fill="#f472b6" stroke="#831843" stroke-width="2"/></svg>')}` });
const EXPEDITION_POLICIES = [{ id: QUICK_REWARD_POLICY_GROWTH, label: '育成' }, { id: QUICK_REWARD_POLICY_PSYCHE, label: 'プシュケー' }, { id: QUICK_REWARD_POLICY_DIAMOND, label: 'ダイヤ' }];
const EXPEDITION_KM_PER_HOUR = 4;
const EXPEDITION_PLACES = [[0, '門'], [6, '風車の丘'], [12, '大岩'], [20, 'つり橋'], [30, '湖'], [45, '雪の峠'], [60, '海']];
const EXPEDITION_CSS = `
.xpd{position:fixed;inset:0;z-index:41000;display:flex;background:var(--mh-bg,#0b1020);color:#fff;padding:var(--mh-sa-top,0px) var(--mh-sa-right,0px) var(--mh-sa-bottom,0px) var(--mh-sa-left,0px)}
.xpd .cols{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.xpd .side{display:flex;flex-direction:column;gap:8px;min-height:0}
.xpd .sc{position:relative;overflow:hidden;border-radius:16px;border:1px solid rgba(255,255,255,.14);flex:1 1 0;min-height:150px;background:url(${EXPEDITION_BG}) 50% 58%/cover;container-type:size}
.xpd .sc .tm{position:absolute;inset:0}.xpd .sc .m{position:absolute}.xpd .sc .m img{width:100%;height:100%}
.xpd .num{position:absolute;left:8px;top:8px;background:rgba(8,12,28,.82);border-radius:12px;padding:8px 12px;z-index:5}
.xpd .xpd-edit{position:absolute;right:8px;top:8px;z-index:6}
.xpd .dfr{display:flex;gap:8px;align-items:stretch}.xpd .dfr>.mhg-tap{flex:1;min-width:0}.xpd .dfr>.mhg-plate{flex:none;min-height:44px;margin:0 1.5px 3px 0!important}
/* 横に並ぶ2つのボタンは、上の端・高さ・幅・字の中心・下の影までそろえ、色だけで見分ける(r1226-031・041。寸法は PlateRow と同じ)。皮(42)より強くするため .mhg-plate を重ねる */
.xpd .xpb{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;align-items:start}
.xpd .xpb>.mhg-plate.mhg-plate.mhg-plate.mhg-plate.mhg-plate{width:auto;height:52px;min-height:52px;margin:2px 2px 8px;padding:0 4px;border-radius:12px;font-size:16px}
html[data-mh-refresh] .xpd .xpb>.mhg-plate.thin.mhg-plate.mhg-plate{--pl-line:rgba(8,26,21,.42);box-shadow:inset 0 0 0 1.5px var(--pl-line),0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #1d3f37}
html[data-mh-refresh] .xpd .xpb>.mhg-plate.thin:enabled{border-width:3px!important}
html[data-mh-refresh] .xpd .xpb>.mhg-plate.thin.mhg-plate.mhg-plate:disabled{--pl-line:#55685d}
html[data-mh-refresh] .xpd .xpb>.mhg-plate.thin.mhg-plate.mhg-plate:enabled:active{transform:translateY(4px);box-shadow:inset 0 0 0 1.5px var(--pl-line),0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #1d3f37}
.xpd .evn{display:grid;grid-template-columns:1fr 1fr 2fr;gap:0 10px;margin-bottom:8px}.xpd .evn>.mhg-plate{width:auto;min-height:44px;margin:0 0 3px!important;padding:0 2px}.xpd .evn>.mhg-seg{display:grid;grid-template-columns:1fr 1fr;margin-left:4px}.xpd .evn>.mhg-seg>button{padding:0;font-size:14px}
.xpd .rw{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:6px;min-height:34px}
.xpd .pm{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;padding:0!important;min-width:44px;font-size:20px!important}
.xpd .list{overflow-y:auto;min-height:0;flex:1;padding-top:0;padding-bottom:0}
.xpd .row{display:grid;grid-template-columns:44px minmax(0,1fr) 44px max(60px,var(--xpv,0px)) 44px;align-items:center;gap:4px;min-height:54px;border-top:1px solid rgba(255,255,255,.08)}.xpd .row:first-child{border-top:0}.xpd .row{content-visibility:auto;contain-intrinsic-size:auto 66px;padding:4px 2px}.xpd .next{position:relative;height:5px;margin:3px 6px 1px 0;border-radius:999px;background:rgba(255,255,255,.16);overflow:hidden}.xpd .next i{position:absolute;left:0;top:0;bottom:0;border-radius:999px}.xpd .al,.xpd .al .list{min-width:0}.xpd .out{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin-top:4px;padding:10px 0 6px;border-top:2px solid rgba(253,224,71,.5)}.xpd .out .mhg-seg{display:grid;grid-template-columns:64px 64px}.xpd .out .mhg-seg>button{padding:0}.xpd .out input{flex:1;min-width:0;height:44px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);padding:0 10px;font-size:16px;font-weight:700;color:#fff}.xpd .more{position:sticky;bottom:0;z-index:2;display:block;width:100%;min-height:44px;border-top:1px solid rgba(255,255,255,.2);background:#10231d;color:#fde047;font-size:13px;font-weight:900}
.xpd .row.auto{grid-template-columns:44px minmax(0,1fr) auto}.xpd .row .pm{margin:0 0 3px!important}
.xpd .face{width:44px;height:44px;overflow:hidden;border-radius:8px}.xpd .face img{width:100%;height:100%}
.xpd .al{display:flex;flex-direction:column;flex:1;min-height:0}
.xpd .g4{display:grid;grid-template-columns:1fr 1fr;gap:6px}.xpd .g4>div{display:flex;align-items:center;gap:6px;padding:6px 10px;min-width:0}
.xpd .road{position:relative;height:60px;margin:4px 10px 0}.xpd .road svg{position:absolute;inset:0;width:100%;height:100%}.xpd .road .p{position:absolute;transform:translate(-50%,0);bottom:-2px;font-size:11px;font-weight:700;white-space:nowrap}.xpd .road .w{position:absolute;width:32px;height:32px;top:-4px;margin-left:-16px}
.xpd .share{display:flex;gap:2px;height:8px;margin-top:8px;border-radius:999px;overflow:hidden}.xpd .share i{min-width:6px}
.xpd .kinds{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}.xpd .kinds.one{grid-template-columns:1fr}.xpd .kinds>div{display:flex;align-items:center;gap:8px;min-width:0;line-height:1.3}.xpd .kinds i{flex:none;width:44px;height:44px;border-radius:8px;border:2px solid;}.xpd .kinds span{display:block;word-break:keep-all}
.xpd .say{display:flex;align-items:center;gap:8px;margin-top:8px}.xpd .say p{flex:1;background:#fff7e6;color:#3b2a14;border-radius:12px;padding:8px 10px;font-size:13px;font-weight:700;line-height:1.45}
.xpd .rec{overflow-y:auto;min-height:0}
.xpd-fx{position:fixed;inset:0;z-index:41001;overflow:hidden;background:#10201b;color:#fff}.xpd-fx .st{position:absolute;left:50%;top:50%;transform-origin:0 0}
.xpd-fx .a{position:absolute}.xpd-fx .a img{width:100%;height:100%;object-fit:contain}
.xpd-trial{position:fixed;left:50%;top:45.2%;transform:translateX(-50%);z-index:9000;display:flex;align-items:center;gap:12px;border-radius:12px;border:2px solid #b8862f;background:#0b1512;color:#fff;padding:4px 6px 4px 12px;white-space:nowrap}
.xpd-trial i{display:inline-block;width:14px;height:14px;margin-right:6px;border-radius:50%;border:2px solid #fde047}.xpd-trial i.on{background:#fde047}
@media (orientation:portrait),(min-height:601px){.xpd .left.home{flex:1 0 auto}.xpd .left.home .sc{min-height:120px}.xpd .left.home+.side{flex:0 1 auto}.xpd .left.home+.side>.mhg-plate{flex:none}}
@media (orientation:portrait) and (max-height:780px){.xpd .left.home .sc{min-height:92px}.xpd .kinds i{width:40px;height:40px}.xpd .share,.xpd .kinds,.xpd .say{margin-top:5px}}
@media (orientation:portrait) and (max-height:620px){.xpd .sc{min-height:96px}.xpd .rw{min-height:28px}.xpd .sc:has(.num) .tm{left:46%}.xpd .num{padding:6px 10px}.xpd .num:has([data-expedition-song-laps]) .lead{display:none}.xpd .left{flex:none!important}.xpd .left .sc{flex:none;height:96px}}
@media (orientation:portrait) and (max-height:700px){.xpd .side:has([data-expedition-count-note]) .rw{min-height:22px}.xpd .side:has([data-expedition-count-note]) .rw .mhg-ico{--ico:22px!important}}
@media (orientation:portrait) and (max-height:620px){.xpd .rws:has(+.brks) .rw{min-height:22px}.xpd .rws:has(+.brks) .mhg-ico{--ico:22px!important}.xpd .sc:has(.num) .tm{transform:scale(.84);transform-origin:50% 100%}.xpd .sc:has(.num) .xpd-edit{top:2px;right:4px}}
@media (max-width:360px){.xpd .g4 b.long{font-size:13px}.xpd .dfr .df{display:none}}
@media (orientation:landscape) and (max-height:600px) and (max-width:720px){.xpd .g4 b{font-size:13px}}
@media (max-width:360px){.xpd .al .list{padding-left:6px;padding-right:6px}.xpd .row{grid-template-columns:36px minmax(0,1fr) 40px var(--xpv,48px) 40px}.xpd .row .face{width:36px;height:36px}.xpd .row .pm{min-width:40px}}
@media (orientation:landscape) and (max-height:600px){.xpd .cols{flex-direction:row}.xpd .cols>.sc,.xpd .cols>.left{flex:0 0 40%;min-height:0}.xpd .left{display:flex;flex-direction:column;gap:8px}.xpd .side{flex:1;overflow-y:auto}.xpd .mh-screen-head{margin-bottom:6px!important;padding-bottom:2px!important}
.xpd .side{gap:6px}.xpd .side>.mh-panel{padding-top:4px;padding-bottom:4px}.xpd .rws{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}.xpd .rec{padding-top:8px!important;padding-bottom:8px!important}.xpd .al{display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:1fr auto;gap:0 12px}.xpd .al .list{grid-column:2;grid-row:1/3}.xpd .al .foot{grid-column:1;grid-row:2}.xpd-trial{left:75%;top:auto;bottom:8px}
.xpd .rws{grid-template-columns:auto auto;gap:0 12px}.xpd .rws .rw{min-height:28px;grid-template-columns:24px 1fr auto}.xpd .rws .mhg-ico{--ico:22px!important}.xpd .rws .rw>span:not(.mhg-ico){font-size:12px;letter-spacing:-.03em;line-height:1.2;word-break:keep-all}.xpd .rws .rw>b{font-size:15px;letter-spacing:-.02em}
.xpd .side>.go2{position:sticky;bottom:0;z-index:2;padding-bottom:4px;background:var(--mh-bg,#0b1020)}}
@media (orientation:landscape) and (max-height:600px) and (max-width:720px){.xpd .al{grid-template-columns:232px minmax(0,1fr);gap:0 8px}.xpd [data-expedition-alloc-note]{font-size:11px;line-height:16px;margin-bottom:0}.xpd .al .list{padding-left:6px;padding-right:6px}.xpd .row{grid-template-columns:36px minmax(0,1fr) 40px var(--xpv,48px) 40px}.xpd .row .face{width:36px;height:36px}.xpd .row .pm{min-width:40px}}
/* 場面が細い横の画面は、「編成を変える」を上の段・たまった旅の枠をその下の段に置く */
@media (orientation:landscape) and (max-height:600px) and (max-width:780px){.xpd .sc:has(.xpd-edit) .num{top:46px;padding:4px 10px}.xpd .sc:has(.xpd-edit) .num:has([data-expedition-song-laps]) .lead{display:none}}
@media (orientation:landscape) and (max-height:600px){.xpd .cols>.left.home{flex:1 1 0}.xpd .road{height:50px;margin-top:0}.xpd .road .w{width:28px;height:28px;top:3px;margin-left:-14px}.xpd .share,.xpd .kinds{margin-top:4px}.xpd .kinds{gap:4px}.xpd .kinds i{width:34px;height:34px}}
@media (orientation:landscape) and (max-height:600px){.xpd .side:has([data-expedition-break-all]){gap:3px}.xpd .side:has([data-expedition-break-all]) .rw{min-height:24px}.xpd .side:has([data-expedition-break-all]) .brks{margin-top:0}}
@media (orientation:landscape) and (max-height:600px){.xpd .rws.one{grid-template-columns:1fr 1fr}.xpd .rws.one .rw>span:not(.mhg-ico){position:absolute;clip-path:inset(50%);white-space:nowrap}}
@media (orientation:portrait) and (max-height:620px){.xpd .rws.five .rw{min-height:19px!important;line-height:19px}.xpd .side:has(.rws.five){gap:6px}}
@media (orientation:landscape) and (max-height:600px) and (max-width:720px){.xpd .rws{grid-template-columns:1fr 1fr}.xpd .rws .rw>span:not(.mhg-ico){position:absolute;clip-path:inset(50%);white-space:nowrap}}
@media (orientation:landscape) and (max-height:600px){.xpd .rws.five{grid-template-columns:repeat(3,minmax(0,1fr))}.xpd .rws.five .rw>span:not(.mhg-ico){position:absolute;clip-path:inset(50%);white-space:nowrap}}
`;
const expeditionFmt = (n) => Math.round(Number(n) || 0).toLocaleString();
const expeditionTimeText = (ms) => { const m = Math.floor(ms / 60000); return m < 1 ? '1分たらず' : m < 60 ? `${m}分` : `${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}`; };
const expeditionPaceText = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s}秒` : `${Math.floor(s / 60)}分${s % 60 ? `${s % 60}秒` : ''}`; };
const expeditionStill = () => { try { return !!window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const expeditionSe = (name, volume = 0.5) => { try { if (Audio_.fgPlaySeFile && !(Audio_.isBackgroundSeQuiet && Audio_.isBackgroundSeQuiet())) Promise.resolve(Audio_.fgPlaySeFile(`audio/${name}.mp3`, { now: true, db: 20 * Math.log10(volume) })).catch(() => {}); } catch { /* 音が出ない端末では絵だけ */ } };
const ExpeditionMon = ({ mon }) => (mon.imgUrl ? <DyedMonsterImage baseId={mon.id} src={mon.imgUrl} alt={mon.masuName || mon.name || ''} masuColors={mon.colors} className="object-contain" style={{ width: '100%', height: '100%' }} draggable={false}/> : <span style={{ fontSize: 48 }}>{mon.emoji}</span>);
const ExpeditionFace = ({ mon }) => <div className="face">{mon.imgUrl ? <DyedMonsterImage baseId={mon.id} src={mon.iconUrl || mon.imgUrl} alt="" masuColors={mon.colors} className="object-contain" style={{ width: '100%', height: '100%' }} draggable={false}/> : mon.emoji}</div>;
// 手前の左が勇者モン。[左から%, 下から%, 大きさ(場面の高さに対する%)]
const EXPEDITION_SPOTS = { 1: [[50, 2, 62]], 2: [[30, 2, 56], [72, 4, 48]], 3: [[22, 2, 52], [80, 2, 44], [52, 16, 46]], 4: [[18, 2, 50], [85, 2, 42], [38, 15, 50], [67, 15, 40]] };
const ExpeditionScene = ({ team, onEdit = null, children }) => (
  <div className="sc" data-expedition-scene={team.length}>
    <div className="tm">{team.map((mon, i) => { const [x, y, s] = EXPEDITION_SPOTS[team.length][i]; return <div key={i} className="m" style={{ left: `${x}%`, bottom: `${y}%`, width: `min(${s}cqh,${Math.round(s * 0.86)}cqw)`, height: `min(${s}cqh,${Math.round(s * 0.86)}cqw)`, transform: 'translateX(-50%)', zIndex: i < 2 ? 3 : 1 }}><ExpeditionMon mon={mon}/></div>; })}</div>
    {children}{onEdit && <ChipButton className="xpd-edit" data-expedition-edit onClick={onEdit}>編成を変える</ChipButton>}
  </div>
);
const ExpeditionShell = ({ title, back, onBack, right = null, children }) => <div className={SCREEN_SHELL_CLASS} style={{ padding: 12 }}><ScreenHead title={title} onBack={onBack} backLabel={back} right={right}/>{children}</div>;

// ---- 動く場面(出発・受け取り)。390×844 / 844×390 の紙に描いて、画面に合わせて大きさを変える ----
const expeditionClip = (v) => Math.max(0, Math.min(1, v)), expeditionP = (t, at, len) => expeditionClip((t - at) / len), expeditionOut = (v) => 1 - (1 - v) ** 3, expeditionBack = (v) => 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2;
const useExpeditionStage = () => {
  const measure = () => { const W = window.innerWidth, H = window.innerHeight, land = W > H, w = land ? 844 : 390, h = land ? 390 : 844; return { land, w, h, k: Math.min(W / w, H / h) }; };
  const [stage, setStage] = useState(measure);
  useEffect(() => { const f = () => setStage(measure()); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  return stage;
};
// 時刻を渡して描く。終わったら1回だけ onEnd。押すと終わりまで飛ばす
const useExpeditionClock = (length, draw, se, onEnd, deps) => {
  const skipRef = useRef(null), doneRef = useRef(false);
  React.useLayoutEffect(() => {
    let raf = 0, start = 0, played = 0, now = doneRef.current || expeditionStill() ? length : 0;
    const finish = () => { draw(length); if (!doneRef.current) { doneRef.current = true; if (onEnd) onEnd(); } };
    const frame = (at) => { if (!start) start = at - now; now = at - start; while (played < se.length && se[played][1] <= now) { if (now - se[played][1] < 300) expeditionSe(se[played][0], se[played][2]); played += 1; } if (now >= length) { finish(); return; } draw(now); raf = requestAnimationFrame(frame); };
    skipRef.current = () => { cancelAnimationFrame(raf); finish(); };
    if (now >= length) finish(); else { draw(0); raf = requestAnimationFrame(frame); }
    return () => cancelAnimationFrame(raf);
  }, deps);
  return skipRef;
};
const ExpeditionBack = ({ land, box }) => <><div ref={box} className="a" style={land ? { inset: '-60px -200px', background: `url(${EXPEDITION_BG}) 50% 62%/cover` } : { left: -120, right: -120, top: -60, height: 804, background: `url(${EXPEDITION_BG}) 50% 0/auto 804px` }}/>
  <div className="a" style={{ inset: '-200px', background: `linear-gradient(180deg,transparent ${land ? 62 : 66}%,rgba(13,26,22,${land ? 0.6 : 1}) ${land ? 90 : 76}%)` }}/></>;
const EXPEDITION_TITLE = { left: 0, right: 0, textAlign: 'center', fontSize: 32, fontWeight: 900, textShadow: '0 3px 0 rgba(60,30,10,.7)', zIndex: 8 };
const EXPEDITION_WALK = { portrait: [[96, 560, 200], [306, 564, 166], [146, 446, 196], [286, 448, 150]], land: [[92, 340, 180], [350, 342, 150], [186, 264, 170], [318, 268, 132]] };
const expeditionWalkSpots = (land, n) => { const s = EXPEDITION_WALK[land ? 'land' : 'portrait']; return n === 1 ? [[land ? 220 : 195, s[0][1], s[0][2]]] : s.slice(0, n); };

const ExpeditionDepart = ({ team, onEnd }) => {
  const { land, w, h, k } = useExpeditionStage(), els = useRef([]), title = useRef(null), spots = expeditionWalkSpots(land, team.length), length = 2700 + team.length * 280;
  const road = land ? [[250, 300, 0.6], [330, 262, 0.36], [300, 236, 0.2], [310, 220, 0.09]] : [[250, 460, 0.66], [160, 400, 0.4], [205, 352, 0.22], [185, 322, 0.1]];
  const draw = (t) => {
    const ti = expeditionP(t, 100, 300); if (title.current) { title.current.style.opacity = ti; title.current.style.transform = `scale(${0.7 + 0.3 * expeditionOut(ti)})`; }
    els.current.forEach((el, i) => { if (!el || !spots[i]) return; const order = team.length - 1 - i, at = 500 + order * 280, v = expeditionP(t, at, 2050), [x0, y0] = spots[i], pts = [[x0, y0, 1], ...road], q = v * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(q)), L = (j) => pts[a][j] + (pts[a + 1][j] - pts[a][j]) * (q - a), walking = v > 0 && v < 1;
      const hop = walking ? Math.abs(Math.sin(v * Math.PI * 9)) * 14 * L(2) : t < at ? Math.abs(Math.sin(t / 160 + i)) * 5 : 0;
      el.style.transform = `translate(${L(0) - x0}px,${L(1) - y0 - hop}px) scale(${L(2)}) rotate(${walking ? Math.sin(v * Math.PI * 9) * 4 : 0}deg)`; el.style.opacity = 1 - expeditionP(v, 0.93, 0.07); el.style.zIndex = Math.round(L(2) * 100); });
  };
  const skip = useExpeditionClock(length, draw, Array.from({ length: 8 }, (_, i) => ['se-mb-hop', 550 + i * 270, 0.34 - i * 0.035]), onEnd, [land]);
  return <div className="xpd-fx" data-expedition-depart onClick={() => skip.current && skip.current()}><div className="st" style={{ width: w, height: h, transform: `scale(${k}) translate(-50%,-50%)` }}>
    <ExpeditionBack land={land}/><div ref={title} className="a" style={{ ...EXPEDITION_TITLE, top: land ? 16 : 44 }}>いってらっしゃい!</div>
    {team.map((mon, i) => <div key={i} ref={(el) => { els.current[i] = el; }} className="a" style={{ left: spots[i][0] - spots[i][2] / 2, top: spots[i][1] - spots[i][2], width: spots[i][2], height: spots[i][2], transformOrigin: '50% 100%' }}><ExpeditionMon mon={mon}/></div>)}
  </div></div>;
};

// 受け取り。袋の大きさ・光は 〜30周 / 〜200周 / それ以上 の3段階
const EXPEDITION_BAGS = [{ bag: 104, ray: 0.35, rays: 10, n: 12, col: '#fff3c4' }, { bag: 138, ray: 0.6, rays: 14, n: 24, col: '#ffe08a' }, { bag: 178, ray: 0.9, rays: 18, n: 40, col: '#ffd34d' }];
const EXPEDITION_RETURN_SE = [['se-mb-hop', 180, 0.35], ['se-mb-hop', 420, 0.35], ['se-mb-hop', 660, 0.35], ['se-mb-hop', 880, 0.35], ['se-mb-p-box-put', 1170, 0.7], ['se-mb-p-cloth', 1360, 0.5], ['se-mb-p-gather', 1420, 0.5], ['se-mb-p-cloth', 1650, 0.6], ['se-rw-happy', 1960, 0.95], ['se-mb-p-firework', 1980, 0.35], ['se-mb-p-coins', 2700, 0.4], ['se-lf-bond', 3020, 0.7]];
const expeditionGoods = (got) => [[EXPEDITION_ITEM.xp, 'ブリーダー|経験値', got.xp], [EXPEDITION_ITEM.gold, 'ダイヤ', got.gold], [EXPEDITION_ITEM.bond, '絆経験値', got.bond], [EXPEDITION_ITEM.psyche, '虹のプシュケー', got.psyche], ...(got.shard > 0 ? [[EXPEDITION_ITEM.shard, '勇者の証片', got.shard]] : [])]; // 証片は GOD だけ
const ExpeditionReturn = ({ team, result, homeMons, onClose }) => {
  const { land, w, h, k } = useExpeditionStage(), R = useRef({}), set = (key) => (el) => { R.current[key] = el; }, [ended, setEnded] = useState(false);
  const goods = expeditionGoods(result.got).filter((row) => row[2] > 0), T = EXPEDITION_BAGS[result.loops <= 30 ? 0 : result.loops <= 200 ? 1 : 2], spots = expeditionWalkSpots(land, team.length), cx = land ? 230 : 195, by = land ? 366 : 588, burst = by - T.bag * 0.55, OPEN = 1980, many = goods.length > 4, cw = land ? 176 : 175, ch = many ? (land ? 54 : 48) : land ? 82 : 66, cX = (i) => (land ? 478 : 16) + (i % 2) * (cw + 8), cY = (i) => (land ? 86 : 616) + (i >> 1) * (ch + (many ? 4 : 8)); // 5つ(GOD の証片)の時は札を低くして3段
  const lvOf = (id) => result.bonds.find((b) => b.id === String(id)), rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const bits = Array.from({ length: T.n }, (_, i) => { const a = -Math.PI * (0.08 + 0.84 * rnd(i)), v = 190 + 330 * rnd(i + 99) * (0.6 + T.ray * 0.4); return { vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: 700 + 500 * rnd(i + 3), s: 5 + rnd(i + 7) * 9 }; });
  const wait = homeMons[0], waitLv = wait && lvOf(wait.masuId);
  const draw = (t) => {
    const r = R.current, since = t - OPEN, fall = expeditionP(t, 1000, 180), q = since > 0 && since < 260 ? Math.sin(since / 18) * 5 * (1 - since / 260) : 0; if (!r.bag) return;
    r.bg.style.transform = `translate(${q}px,${q * 0.6}px)`;
    team.forEach((_, i) => { const el = r[`m${i}`], lv = r[`l${i}`], [x, , size] = spots[i], v = expeditionP(t, i * 60, 980), gone = (1 - (1 - (1 - v) ** 1.25)) * (w - x + size + 200), step = v > 0 && v < 1; let y = step ? -Math.abs(Math.sin(v * Math.PI * 5)) * 22 : 0; const j = expeditionP(t, OPEN, 360); if (j > 0 && j < 1) y -= Math.sin(j * Math.PI) * 16;
      const u = t - (3020 + i * 70); if (lv && u > 0 && u < 520) y -= Math.abs(Math.sin(u / 520 * Math.PI * 2)) * 34; el.style.transform = `translate(${gone}px,${y}px) rotate(${step ? Math.sin(v * Math.PI * 5) * 4 : 0}deg)`; if (lv) { const l = expeditionP(t, 3020 + i * 70, 220); lv.style.opacity = l; lv.style.transform = `translateY(${(1 - expeditionBack(l)) * 14}px)`; } });
    if (r.wl) r.wl.style.opacity = expeditionP(t, 3300, 220);
    const sw = expeditionP(t, 1330, OPEN - 1330), wob = sw > 0 && sw < 1 ? Math.sin((t - 1330) / (46 - sw * 14)) * (2 + sw * 9) : 0, puff = sw > 0 ? 1 + sw * 0.2 + Math.abs(Math.sin(sw * Math.PI * 3)) * 0.08 : 1, sq = t > 1180 && t < 1330 ? Math.sin((t - 1180) / 150 * Math.PI) * 0.16 : 0, pop = expeditionP(t, OPEN, 150);
    r.bag.style.opacity = t < 1000 ? 0 : 1 - pop; r.bag.style.transform = `translateY(${-(1 - fall * fall) * 260}px) rotate(${wob}deg) scale(${(puff + sq) * (1 + pop * 0.5)},${(puff - sq) * (1 + pop * 0.5)})`;
    const o = expeditionP(t, OPEN - 60, 200), fade = 1 - 0.72 * expeditionP(t, OPEN + 500, 700); r.rays.style.opacity = o * fade * T.ray; r.rays.style.transform = `rotate(${t / 60}deg) scale(${0.4 + 0.6 * expeditionOut(o)})`;
    r.glow.style.opacity = Math.max(sw * 0.5 * (since < 0 ? 1 : 0), o * (1 - expeditionP(t, OPEN + 120, 620))) * (0.55 + T.ray * 0.35); r.glow.style.transform = `scale(${since < 0 ? 0.35 + sw * 0.35 : 0.7 + expeditionOut(expeditionP(t, OPEN, 380)) * (0.4 + T.ray * 0.7)})`; r.dim.style.opacity = 0.3 * expeditionP(t, 1330, 500) * (1 - 0.5 * expeditionP(t, 2900, 400));
    bits.forEach((b, i) => { const v = since / b.d, s = Math.max(0, since) / 1000; r[`b${i}`].style.opacity = v <= 0 || v >= 1 ? 0 : Math.min(1, (1 - v) * 2); r[`b${i}`].style.transform = `translate(${b.vx * s}px,${b.vy * s + 420 * s * s}px) rotate(${since / 3}deg)`; });
    goods.forEach((row, i) => { const at = OPEN + 60 + i * 80, v = expeditionP(t, at, 560), e = v * v * (3 - 2 * v), x1 = cX(i) + 10, y1 = cY(i) + ch / 2 - 22, x0 = cx - 22, y0 = burst - 22, up = land ? 150 : 260; r[`i${i}`].style.opacity = v > 0 ? 1 : 0; r[`i${i}`].style.transform = `translate(${x0 + (x1 - x0) * e}px,${y0 + (y1 - y0) * e - up * 3.2 * v * (1 - v)}px) scale(${1 + Math.sin(v * Math.PI) * 0.9}) rotate(${(1 - v) * 200}deg)`;
      r[`c${i}`].style.opacity = expeditionP(t, at + 380, 180); const n = expeditionOut(expeditionP(t, at + 560, 620)); r[`n${i}`].textContent = n > 0 ? `+${expeditionFmt(row[2] * n)}` : ''; });
    const ti = expeditionP(t, 760, 300); r.title.style.opacity = expeditionClip(ti * 2); r.title.style.transform = `scale(${0.6 + 0.4 * expeditionBack(ti)})`;
  };
  const skip = useExpeditionClock(4000, draw, EXPEDITION_RETURN_SE, () => setEnded(true), [land]);
  const Lv = (b, label = '') => <span style={{ display: 'inline-block', background: 'rgba(8,12,28,.82)', borderRadius: 8, padding: '2px 8px' }}>{label}Lv.{b.before}<span style={{ color: '#fde047' }}> → {b.after}</span></span>;
  return <div className="xpd-fx" data-expedition-return={ended ? 'end' : 'play'} onClick={() => { if (!ended && skip.current) skip.current(); }}><div className="st" style={{ width: w, height: h, transform: `scale(${k}) translate(-50%,-50%)` }}>
    <ExpeditionBack land={land} box={set('bg')}/><div ref={set('dim')} className="a" style={{ inset: -400, background: '#0d1a2b', opacity: 0, zIndex: 2 }}/>
    {wait && waitLv && <><div className="a" style={{ left: land ? 392 : 302, top: land ? 150 : 262, width: 88, height: 88 }}><ExpeditionMon mon={wait}/></div><div ref={set('wl')} className="a" style={{ left: land ? 300 : 206, top: land ? 126 : 236, width: 180, textAlign: 'right', fontSize: 13, fontWeight: 900, whiteSpace: 'nowrap', opacity: 0, zIndex: 8 }}>{Lv(waitLv, homeMons.length > 1 ? `るすばん${homeMons.length}体 ` : 'るすばん ')}</div></>}
    <div ref={set('rays')} className="a" style={{ left: cx - 500, top: burst - 500, width: 1000, height: 1000, borderRadius: '50%', zIndex: 2, opacity: 0, background: `repeating-conic-gradient(${T.col} 0 ${180 / T.rays}deg,transparent ${180 / T.rays}deg ${360 / T.rays}deg)`, WebkitMaskImage: 'radial-gradient(circle,#000 0,rgba(0,0,0,.5) 22%,transparent 46%)', maskImage: 'radial-gradient(circle,#000 0,rgba(0,0,0,.5) 22%,transparent 46%)' }}/>
    <div ref={set('glow')} className="a" style={{ left: cx - 220, top: burst - 220, width: 440, height: 440, zIndex: 4, opacity: 0, background: `radial-gradient(circle,#fffbe6 0,${T.col} 18%,transparent 62%)` }}/>
    {team.map((mon, i) => { const [x, y, s] = spots[i], b = lvOf(mon.masuId); return <React.Fragment key={i}><div ref={set(`m${i}`)} className="a" style={{ left: x - s / 2, top: y - s, width: s, height: s, zIndex: i < 2 ? 3 : 1 }}><ExpeditionMon mon={mon}/></div>{b && b.after > b.before && <div ref={set(`l${i}`)} className="a" style={{ left: x - 60, top: y - s - 10, width: 120, textAlign: 'center', fontSize: 13, fontWeight: 900, whiteSpace: 'nowrap', opacity: 0, zIndex: 8 }}>{Lv(b)}</div>}</React.Fragment>; })}
    <img ref={set('bag')} className="a" src="images/home-refresh/home/gift.webp" alt="" style={{ left: cx - T.bag / 2, top: by - T.bag, width: T.bag, height: T.bag, transformOrigin: '50% 92%', opacity: 0, zIndex: 5 }}/>
    {bits.map((b, i) => <div key={i} ref={set(`b${i}`)} className="a" style={{ left: cx, top: burst, width: b.s, height: b.s, background: ['#fde047', '#fff7d6', '#fbbf24', '#f9a8d4'][i % 4], borderRadius: i % 3 ? '50%' : 2, opacity: 0, zIndex: 6 }}/>)}
    {goods.map(([src, name], i) => <React.Fragment key={name}><div ref={set(`c${i}`)} className="a mh-panel rounded-2xl border border-white/10 bg-slate-900/70" style={{ left: cX(i), top: cY(i), width: cw, height: ch, opacity: 0, zIndex: 7 }}><div style={{ position: 'absolute', left: 62, top: '50%', transform: 'translateY(-50%)', whiteSpace: 'nowrap', lineHeight: many ? 1.15 : undefined }}><div style={{ fontSize: 11, fontWeight: 700, color: '#cbd5e1' }}>{name.replace('|', '')}</div><b ref={set(`n${i}`)} style={{ fontSize: 16, fontWeight: 900, color: '#fde047', fontVariantNumeric: 'tabular-nums' }}/></div></div><img ref={set(`i${i}`)} className="a" src={src} alt="" style={{ left: 0, top: 0, width: 44, height: 44, objectFit: 'contain', opacity: 0, zIndex: 9 }}/></React.Fragment>)}
    <div ref={set('title')} className="a" style={{ ...EXPEDITION_TITLE, top: land ? 16 : 44, opacity: 0 }}>おかえり!</div>
    {ended && <div className="a" style={{ left: land ? 478 : 16, top: land ? 296 : 772, width: land ? 360 : 358, zIndex: 9 }}><PlateButton wide onClick={(e) => { e.stopPropagation(); onClose(); }}>旅の記録 ▶</PlateButton></div>}
  </div></div>;
};

// ---- 旅の記録。本当の記録がある物だけで作る ----
// [名前, 色, 絵]。絵は正方形の枠に、2人の顔が入る所を切り出す(大きさ・位置は 320×320 の看板の絵から)。
// other は、ほかの3つに入らない全部(ホーム・助手ライフ・マーケット・神殿・お話など。expeditionKindOf)なので、下のタブの「ホーム」と同じ絵にする
const EXPEDITION_KIND_VIEW = { beat: ['ビート', '#a78bfa', 'url(images/home/facility-beat.webp) 12% 17%/160%'], success: ['サクセス', '#86efac', 'url(images/home/facility-success.webp) 67% 5%/149%'], battle: ['バトル', '#fca5a5', 'url(images/home/facility-battle.webp) 43% 90%/188%'], other: ['ホーム・助手ライフなど', '#7dd3fc', 'url(images/home-refresh/home/nav-home.webp) 50% 50%/96%'] };
const expeditionSay = (trip, km) => trip.best ? `${trip.best.name} の ${expeditionFmt(trip.best.score)}点、丘の上まで聞こえてたよ!` : trip.songs >= 5 ? `${trip.songs}曲ぶんの音楽と歩いたよ!` : km >= 12 ? 'こんなに遠くまで来られたよ!' : 'いい景色だったよ。また行こうね!';
// 自動限界突破で使う数の1行(受け取る前と、旅の記録)
const ExpeditionSpent = ({ broke, all = false }) => { // all … 周の数を減らしている時の、「全部受け取る」で使う数。絵の名前は読み上げに残す
  if (!broke) return null;
  const word = (t) => <span className="sr-only">{t}</span>, cost = (src, t, v) => <span className="inline-flex items-center">{word(t)}<GameIcon src={src} size={16}/>−{expeditionFmt(v)}</span>;
  return <div className="brk flex flex-wrap items-center justify-between gap-x-2 text-[11px] font-bold leading-4 tabular-nums" {...{ [all ? 'data-expedition-break-all' : 'data-expedition-break']: broke.count }}><span className="whitespace-nowrap">{all ? <>全部なら {word('自動限界突破 ')}</> : '自動限界突破 '}{expeditionFmt(broke.count)}回</span><span className="flex gap-2 whitespace-nowrap text-red-400">{cost(EXPEDITION_ITEM.gold, 'ダイヤ ', broke.gold)}{cost(EXPEDITION_ITEM.psyche, '・プシュケー ', broke.psyche)}</span></div>;
};
// 受け取った周で進んだミッションの数(r1223-948)
const ExpeditionMission = ({ mission }) => (mission ? <div className="mb-1 mt-1 flex flex-wrap justify-between gap-x-2 text-[11px] font-bold leading-4 tabular-nums" data-expedition-mission><span className="whitespace-nowrap">ミッション</span><span className="whitespace-nowrap">クイック +{expeditionFmt(mission.quick)}・勝った数 +{expeditionFmt(mission.wins)}</span></div> : null);
const ExpeditionRecord = ({ team, result, folded, onFold, onClose, back }) => {
  const trip = result.trip, km = trip.ms / 3600000 * EXPEDITION_KM_PER_HOUR, passed = EXPEDITION_PLACES.filter(([v]) => v <= km + 0.05).length - 1, from = Math.max(0, Math.min(EXPEDITION_PLACES.length - 3, passed - 1)), places = EXPEDITION_PLACES.slice(from, from + 3), span = places[2][0] - places[0][0], xOf = (v) => 6 + 88 * Math.max(0, Math.min(1, (v - places[0][0]) / span)), at = xOf(km);
  const kinds = EXPEDITION_KINDS.filter((id) => trip.kinds[id] >= 60000).sort((a, b) => trip.kinds[b] - trip.kinds[a]), songLaps = Math.min(result.loops, trip.songLaps), ROAD = 'M6 26 C 20 6, 34 40, 50 22 S 80 8, 94 26', hero = team[0], big = { fontSize: 32, lineHeight: 1.1, color: '#fde047', whiteSpace: 'nowrap' };
  return <ExpeditionShell title="おかえり!" back={back} onBack={onClose}><div className="cols" data-expedition-record>
    <div className="left home" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}><ExpeditionScene team={team}/>
      <div className="g4">{expeditionGoods(result.got).map(([src, name, v]) => <div key={name} className={SCREEN_PANEL_FLAT_CLASS} aria-label={name.replace('|', '')}><GameIcon src={src} size={28}/><b className={`truncate text-[16px] font-black tabular-nums${v >= 1e6 ? ' long' : ''}`} style={{ color: '#fde047' }}>+{expeditionFmt(v)}</b></div>)}</div></div>
    <div className="side">
      <section className={`rec ${SCREEN_PANEL_CLASS}`}>
        <div className="flex items-center justify-between"><h3 className="text-[16px] font-black">旅の記録</h3><ChipButton data-expedition-fold onClick={onFold}>{folded ? '開く' : 'たたむ'}</ChipButton></div>
        <ExpeditionSpent broke={result.broke}/><ExpeditionMission mission={result.mission}/>
        {!folded && <><div className="flex items-end justify-between"><div><div className="text-[11px] font-bold text-slate-300">遊んだ時間</div><b className="font-black tabular-nums" style={big}>{trip.ms < 60000 ? '0' : trip.ms >= 3600000 ? Math.floor(trip.ms / 3600000) : Math.floor(trip.ms / 60000)}<span className="text-[16px]">{trip.ms >= 3600000 ? '時間' : '分'}</span>{trip.ms >= 3600000 && Math.floor(trip.ms / 60000) % 60 > 0 && <>{Math.floor(trip.ms / 60000) % 60}<span className="text-[16px]">分</span></>}</b></div>
          <div className="text-right"><div className="text-[11px] font-bold text-slate-300">歩いた道のり</div><b className="font-black tabular-nums" style={big}>{km.toFixed(1)}<span className="text-[16px]">km</span></b></div></div>
        <div className="road"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d={ROAD} fill="none" stroke="rgba(255,255,255,.25)" strokeWidth="5" vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg><svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{ clipPath: `inset(-10px ${100 - at}% -10px 0)` }}><path d={ROAD} fill="none" stroke="#fbbf24" strokeWidth="5" vectorEffect="non-scaling-stroke" strokeLinecap="round"/></svg>
          {places.map(([v, name]) => <span key={name} className="p" style={{ left: `${xOf(v)}%` }}>{name}</span>)}{hero && <div className="w" style={{ left: `${at}%` }}><ExpeditionMon mon={hero}/></div>}</div>
        {kinds.length > 1 && <div className="share" aria-hidden="true">{kinds.map((id) => <i key={id} style={{ flex: `${trip.kinds[id]} 1 0`, background: EXPEDITION_KIND_VIEW[id][1] }}/>)}</div>}
        {kinds.length > 0 && <div className={`kinds${kinds.length === 1 ? ' one' : ''}`}>{kinds.map((id) => { const [name, color, art] = EXPEDITION_KIND_VIEW[id]; return <div key={id} data-expedition-kind={id}><i style={{ background: `${art} no-repeat border-box #1d3a4d`, borderColor: color }}/><div className="min-w-0"><span className="text-[11px] font-black">{name.split('・').map((t, i) => <React.Fragment key={t}>{i > 0 && <>・<wbr/></>}{t}</React.Fragment>)}</span><span className="text-[13px] font-black tabular-nums">{expeditionTimeText(trip.kinds[id])}</span></div></div>; })}</div>}
        {hero && <div className="say"><ExpeditionFace mon={hero}/><p style={JA_LABEL_STYLE}>{jaWrap(expeditionSay(trip, km))}</p></div>}</>}
        <div className="mt-2 flex flex-wrap justify-between gap-x-3 text-[11px] font-bold text-slate-300"><span>{songLaps > 0 ? `時間で ${expeditionFmt(result.loops - songLaps)}周・曲などで ${expeditionFmt(songLaps)}周` : `時間で ${expeditionFmt(result.loops)}周`}</span><span>これまで {expeditionFmt(result.total.trips)}回・{expeditionTimeText(result.total.ms)}</span></div>
      </section>
      <PlateButton wide onClick={onClose}>閉じる</PlateButton></div>
  </div></ExpeditionShell>;
};

// ---- 受け取り・絆を分ける ----
// 「−」「＋」。押すと少しずつ、押し続けると一度に(＋は残り全部・−は0)。r1226-060
const ExpeditionHold = ({ onTap, onHold, ...rest }) => {
  const timer = useRef(null), held = useRef(false), stop = () => clearTimeout(timer.current), up = () => { stop(); if (held.current) setTimeout(() => { held.current = false; }, 60); };
  useEffect(() => stop, []);
  return <PlateButton thin className="pm" {...rest} onPointerDown={() => { stop(); held.current = false; timer.current = setTimeout(() => { held.current = true; onHold(); }, 500); }} onPointerUp={up} onPointerLeave={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()} onClick={() => { stop(); if (held.current) held.current = false; else onTap(); }}/>;
};
// back … 左上の「戻る」の読み上げ。ミッションから来た時は「ミッションへ戻る」
const ExpeditionScreen = ({ api, start = null, onClose, back = 'ホームへ戻る' }) => {
  const [data, setData] = useState(null), [viewNow, setView] = useState(start === 'speed' ? 'speed' : 'get'), [guide, setGuide] = useState(null), [policy, setPolicy] = useState(null), [diffNow, setDiff] = useState(null), [loops, setLoops] = useState(null);
  const [free, setFree] = useState(false), [alloc, setAlloc] = useState({}), [asNumber, setAsNumber] = useState(false), [find, setFind] = useState(''), [order, setOrder] = useState('lv'), listRef = useRef(null), outRef = useRef(null), touchedRef = useRef(false), toldRef = useRef(false), [outSeen, setOutSeen] = useState(false), [pick, setPick] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [result, setResult] = useState(null), [folded, setFolded] = useState(false);
  const [openTeam, setOpenTeam] = useState(false); // AUTO設定の「遠征の編成へ」から来た。読み終わったら組み直す画面を出す
  const [edit, setEdit] = useState(null); // 編成を組み直している間 { draft, spot }
  // 受け取る周の欄が空・0 のあいだは進ませない(41-screen-ui.jsx)。欄が画面から消えた・数を入れ直した時は白紙へ戻す
  const countGuard = useCountGuard();
  useEffect(() => { countGuard.onShort(false); }, [viewNow, diffNow, !!edit]);
  useEffect(() => { let alive = true; void api.load().then((d) => { if (!alive) return; const p = d.state.prefs, pol = normalizeQuickRewardPolicy(p.policy); setData(d); setPolicy(pol); setDiff(start === 'speed' && d.ids.includes(api.trialDifficulty()) ? api.trialDifficulty() : d.first); setFree(p.free); setAlloc(Object.fromEntries(Object.entries(p.alloc).filter(([id]) => d.masus.some((m) => String(m.masu.id) === id)))); setFolded(d.state.folded); if (start !== 'speed' && !d.state.started && !Object.keys(d.state.pace).length) setView('first'); if (start === 'team') setOpenTeam(true); else if (start !== 'speed' && start !== 'wait') { void api.markTutorial({ opened: true }); if (expeditionTutorialWanted(d.state, d.tutorial)) openGuide(d); } }); return () => { alive = false; }; }, []);
  // 編成を変えた後。読み直して顔ぶれをそろえる。力だめしは、新しい編成が本体に行き渡った次の描画で始める(api は描画ごとに作り直される)
  const [reload, setReload] = useState(0), [trialAfter, setTrialAfter] = useState(null);
  useEffect(() => { if (!reload) return undefined; let alive = true; void api.load().then((d) => { if (alive) setData(d); }); return () => { alive = false; }; }, [reload]);
  useEffect(() => { if (!trialAfter) return; setTrialAfter(null); const r = api.trial(trialAfter); if (r) { setError(r); setReload((n) => n + 1); } }, [trialAfter]);
  // 最初の案内(2026-12-25 r1223-784)。ページごとに本物の画面へ切り替えて、押す所を光らせる。出して少し見えていたら見た印を付ける
  const openGuide = (d) => { const pages = expeditionTutorialPages(d.state, d.ids, d.ready); setPick(false); setError(''); setGuide({ pages, view: pages[0].view }); };
  useEffect(() => { if (openTeam && data) { setOpenTeam(false); openEdit(); } }, [openTeam, data]);
  const guideOn = !!guide;
  useEffect(() => { if (!guideOn) return undefined; const t = setTimeout(() => { void api.markTutorial({ seen: true }); }, QUICK_GUIDE_SEEN_AFTER_MS); return () => clearTimeout(t); }, [guideOn]);
  const closeGuide = () => { setGuide(null); void api.markTutorial({ seen: true }); };
  const view = guide ? guide.view : viewNow;
  const openEdit = () => { const { plan } = data, has = new Set(data.roster.map((row) => row.entry)), keep = (entry) => (has.has(entry) ? entry : null); setError(''); setPick(false); setEdit({ spot: 0, draft: { v: 1, hero: keep(plan.hero), distance: plan.distance, difficulty: diffNow, allies: [0, 1, 2].map((i) => ({ rosterEntry: keep(plan.allies[i]?.rosterEntry), slot: Number.isInteger(plan.allies[i]?.slot) ? plan.allies[i].slot : null })) } }); };
  // 最後のページのボタンは、その人が次に押す物。押すとそのまま進む
  const guideNode = () => {
    if (!guide || !data || typeof QuickGuideOverlay !== 'function') return null;
    const last = guide.pages[guide.pages.length - 1].id, who = api.assistant();
    const go = last === 'x.trial' ? ['力だめしをする ▶', () => { const r = api.trial(diffNow); if (r) setError(r); }] : last === 'x.quick' ? ['クイックへ ▶', () => api.setup()] : last === 'x.auto' ? ['編成を決める ▶', () => openEdit()] : null;
    return <QuickGuideOverlay guideId="expedition" look="plate" pages={guide.pages} assistant={who.assistant} callName={who.callName} onDone={closeGuide} finish={go && { label: go[0], onClick: () => { closeGuide(); go[1](); } }}
      onPage={(p) => setGuide((g) => (g && g.view !== p.view ? { ...g, view: p.view } : g))}/>;
  };
  const wrap = (node) => windowOnTop(<div className={`mh-ontop${refreshWindowClass()}`} style={{ display: 'contents' }}><style>{EXPEDITION_CSS}</style>{node}{guideNode()}</div>);
  if (!data || start === 'wait') return wrap(<div className="xpd" data-expedition="load"/>);
  // まだたまっていない人の受け取りの画面は、案内のあいだだけ見本の数で見せる(押せない・保存しない)
  const { ids, team, masus } = data, sample = !!guide && view === 'get' && !(diffNow && expeditionLaps(data.state, diffNow) >= 1), diff = diffNow || (sample ? 'Beginner' : null);
  const state = sample ? { ...data.state, pool: { [diff]: { laps: EXPEDITION_SAMPLE_LAPS, units: EXPEDITION_SAMPLE_LAPS } }, since: { ...expeditionSinceEmpty(), ms: EXPEDITION_SAMPLE_LAPS * expeditionPace(data.state, diff) } } : data.state, max = diff ? expeditionLaps(state, diff) : 0, count = Math.max(0, Math.min(max, loops === null || sample ? max : loops)), label = (id) => (quickDifficultySetting(id) || {}).label || id;
  const page = (name, node) => wrap(<div className="xpd" data-expedition={name}>{node}</div>);
  if (state.blocked) return page('blocked', <ExpeditionShell title="遠征" back={back} onBack={onClose}><div className="cols"><ExpeditionScene team={team}/><div className="side" style={{ justifyContent: 'center' }}><ScreenEmpty emoji="" lines={['旅の記録を読めません', 'ゲームを開き直してください']}/></div></div></ExpeditionShell>);
  const help = <ChipButton data-expedition-help onClick={() => openGuide(data)}>遊び方</ChipButton>;
  const diffCard = diff && <TapCard className="mh-panel-flat rounded-xl border border-white/10 bg-black/30" style={{ padding: '6px 12px', minHeight: 44 }} data-expedition-difficulty={diff} onClick={() => setPick(true)}><div className="flex items-center justify-between gap-x-2"><span className="df text-[13px] font-bold">難易度</span><b className="truncate pr-3 text-[13px] font-black">{label(diff)}・1周 {expeditionPaceText(expeditionPace(state, diff))}</b></div></TapCard>;
  const picker = pick && <ModalSheet title="難易度" onClose={() => setPick(false)} dataProps={{ 'data-expedition-difficulties': '' }} footer={<ModalSheetButton onClick={() => setPick(false)}>閉じる</ModalSheetButton>}>
      <div className="flex flex-col gap-2">{ids.map((id) => <button key={id} type="button" aria-pressed={id === diff} onClick={() => { setDiff(id); setLoops(null); setPick(false); }} className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl bg-black/30 px-3 text-left" style={{ border: id === diff ? '2px solid #fde047' : '1px solid rgba(255,255,255,.14)' }}><b className="text-[13px] font-black">{label(id)}</b><span className="whitespace-nowrap text-[11px] font-bold tabular-nums text-slate-300">1周 {expeditionPaceText(expeditionPace(state, id))}・{expeditionFmt(expeditionLaps(state, id))}周ぶん</span></button>)}</div></ModalSheet>;
  // 編成を組み直す。決めたら読み直して元の画面へ。「力だめし」は、決めてから(保存と画面の編成がそろってから)始める
  if (edit) {
    const save = async (trial) => {
      if (busy) return; setBusy(true); setError('');
      const ok = await api.saveTeam({ ...edit.draft, difficulty: diff });
      setBusy(false);
      if (!ok) { setError('端末に保存できませんでした。空きを作ってから押してください'); return; }
      if (trial) setTrialAfter(diff); else setReload((n) => n + 1);
      setEdit(null);
    };
    return page('team', <ExpeditionShell title="遠征の編成" back="遠征へ戻る" onBack={() => { setError(''); setEdit(null); }}><ExpeditionTeamView draft={edit.draft} roster={data.roster} spot={edit.spot} onSpot={(spot) => setEdit((cur) => ({ ...cur, spot }))} onDraft={(draft) => { setError(''); setEdit((cur) => ({ ...cur, draft })); }} diffCard={ids.length > 0 ? diffCard : null} error={error} busy={busy} canTrial={ids.length > 0} onSave={() => { void save(false); }} onTrial={() => { void save(true); }}/>{picker}</ExpeditionShell>);
  }
  if (view === 'first') {
    const line = !ids.length ? 'クイックを1回クリアすると出発できる' : !data.ready ? '先に、旅に出る編成を決めよう' : '3周戦うと、旅の速さが決まる';
    return page('first', <ExpeditionShell title="遠征" back={back} onBack={onClose} right={help}><div className="cols"><ExpeditionScene team={team} onEdit={openEdit}/><div className="side" style={{ justifyContent: 'center' }}>
      <section className={SCREEN_PANEL_CLASS} style={{ textAlign: 'center' }}><h3 className="text-[20px] font-black">はじめに力だめし</h3><p className="mt-1 text-[13px] font-bold" style={JA_LABEL_STYLE}>{jaWrap(line)}</p></section>
      {ids.length > 0 && data.ready && diffCard}
      {!ids.length || !data.ready ? <PlateButton wide data-expedition-setup onClick={() => (!ids.length ? api.setup() : openEdit())}>{!ids.length ? 'クイックへ ▶' : '編成を決める ▶'}</PlateButton> : <PlateButton wide data-expedition-trial-start onClick={() => { const r = api.trial(diff); if (r) setError(r); }}>力だめしをする ▶</PlateButton>}
      <PlateButton thin wide data-expedition-later onClick={() => { void api.begin(); setView('depart'); }}>あとで</PlateButton>{error && <p className="text-center text-[11px] font-bold text-red-400">{error}</p>}</div></div>{picker}</ExpeditionShell>);
  }
  if (view === 'speed') { const id = diff, ms = expeditionPace(state, id), known = !!state.pace[id]; return page('speed', <ExpeditionShell title="遠征" back={back} onBack={onClose}><div className="cols"><ExpeditionScene team={team} onEdit={openEdit}/><div className="side" style={{ justifyContent: 'center' }}>
    <section className={SCREEN_PANEL_CLASS} style={{ textAlign: 'center' }}>{known ? <><div className="text-[13px] font-bold">あなたの1周({label(id)})</div><b className="font-black tabular-nums" style={{ fontSize: 44, lineHeight: 1.15, color: '#fde047' }}>{expeditionPaceText(ms)}</b><div className="mt-1 text-[16px] font-black tabular-nums">1時間で {Math.round(3600000 / ms)}周ぶん</div></> : <><h3 className="text-[20px] font-black">まだ勝てなかった</h3><p className="mt-1 text-[13px] font-bold" style={JA_LABEL_STYLE}>{jaWrap('難易度を下げて、もう一度はかろう')}</p></>}</section>
    {diffCard}<PlateButton wide data-expedition-go onClick={() => { void api.begin(); setView('depart'); }}>出発 ▶</PlateButton><PlateButton thin wide onClick={() => { const r = api.trial(id); if (r) setError(r); }}>もう一度はかる</PlateButton>{error && <p className="text-center text-[11px] font-bold text-red-400">{error}</p>}</div></div>{picker}</ExpeditionShell>); }
  if (view === 'depart') return wrap(<ExpeditionDepart team={team} onEnd={onClose}/>);
  if (view === 'fx') return wrap(<ExpeditionReturn team={team} result={result} homeMons={result.bonds.filter((b) => b.after > b.before && !team.some((m) => String(m.masuId) === b.id)).map((b) => masus.find((m) => String(m.masu.id) === b.id)).filter(Boolean).filter((m) => !m.inRoster).map((m) => m.mon)} onClose={() => setView('record')}/>);
  if (view === 'record') return page('record', <ExpeditionRecord team={team} result={result} folded={folded} onFold={() => { setFolded(!folded); void api.fold(!folded); }} onClose={onClose} back={back}/>);

  const got = diff ? expeditionRewards(diff, count, policy) : { xp: 0, gold: 0, bond: 0, psyche: 0, shard: 0 }, awards = got.bond > 0 ? api.awards(got.bond) : [], bondTotal = awards.reduce((s, a) => s + a.gain, 0);
  const receive = async (opt) => {
    if (busy || guide) return; setBusy(true); setError('');
    const r = await api.claim(opt); setBusy(false);
    if (r.ok) { setResult(r); setView('fx'); return; }
    setError(r.reason === 'rest' ? '絆を分け終わっていません' : r.reason === 'short' ? 'たまった旅が足りません' : r.reason === 'save' ? '端末に保存できませんでした。空きを作ってから押してください' : '受け取れませんでした。もう一度押してください');
    if (r.reason === 'rest') setView('alloc');
  };
  // 編成に居て空きもあるのに、割合が0%のまま(上限で0%にした後に、上限が上がったなど)のモンスター。0%のまま受け取った事のある物(prefs.zero)は、決めた事なので数えない
  const zeroOf = (by) => awards.map((a) => String(a.masuId)).filter((id) => !by[id] && !state.prefs.zero.includes(id)).filter((id) => { const m = masus.find((x) => String(x.masu.id) === id); return m && expeditionBondRoom(m.masu, data.cap) > 0; });
  // 配り方と、いっしょにする自動限界突破。受け取る時と同じ計算(見本の間は、突破を見せない)
  const planOf = (loops) => api.forecast({ difficulty: diff, loops, policy, free, alloc }), plan = diff ? planOf(count) : null, broke = !sample && plan ? plan.broke : null;
  // 受け取る周の数を減らしている間は、「全部受け取る」で使う数もそばに出す
  const planAll = diff && !sample && max > 0 && state.total.trips > 0 ? (count === max ? plan : planOf(max)) : null, brokeAll = planAll && count < max && !(planAll.rest > 0) ? planAll.broke : null;
  // 「全部受け取る」: いま選んでいる難易度と方針で、たまった分を全部。絆の分け方は、いま画面で決めている物(開いた時は、前に受け取った時の物)。前は、分け方を直しても前の割合で配っていた(r1226-059)。絆が余る時は受け取らず、分ける画面で余りを見せる(r1223-972・973)
  const receiveAll = () => {
    const all = expeditionRewards(diff, max, policy), sum = (all.bond > 0 ? api.awards(all.bond) : []).reduce((s, a) => s + a.gain, 0), rest = planAll ? planAll.rest : 0;
    // 0%のままのモンスターが居る時は、1度だけ分ける画面へ寄せて知らせる。自分で割合を触った後・もう知らせた後は止めない
    const tell = sum > 0 && free && !touchedRef.current && !toldRef.current && zeroOf(alloc).length > 0;
    if (tell) toldRef.current = true;
    if (tell || (sum > 0 && rest > 0)) { setError(''); setLoops(null); setView('alloc'); return; }
    void receive({ difficulty: diff, loops: max, policy, free, alloc });
  };
  if (view === 'alloc' && plan) {
    const planned = new Map(plan.masus.map((m) => [String(m.id), m])), used = Object.values(alloc).reduce((s, v) => s + v, 0), place = new Map(awards.map((a, i) => [String(a.masuId), i]));
    const rows = masus.filter((m) => place.has(String(m.masu.id))).sort((a, b) => place.get(String(a.masu.id)) - place.get(String(b.masu.id)));
    // 編成外のマスモン。自由の時だけ、編成の下に並べる(r1226-060)
    const outAll = free ? masus.filter((m) => !place.has(String(m.masu.id))) : [], roomOf = new Map(outAll.map((m) => [m, order === 'room' ? expeditionBondRoom(m.masu, data.cap) : expeditionInt(m.masu.bondXp)]));
    const outs = outAll.filter((m) => m.name.includes(find.trim())).sort((a, b) => roomOf.get(b) - roomOf.get(a));
    const seeOut = () => { const list = listRef.current, head = outRef.current; if (list && head) setOutSeen(head.getBoundingClientRect().top < list.getBoundingClientRect().bottom - 60); };
    const put = (next) => { touchedRef.current = true; setAlloc(next); };
    // 「＋」は、残りがあれば残りから。残りが無ければ、いちばん多いモンスターから移す(r1226-059)
    const change = (id, d) => put((cur) => {
      const now = cur[id] || 0, left = Math.max(0, 100 - Object.values(cur).reduce((s, v) => s + v, 0)), out = { ...cur }, tidy = (v) => Math.max(0, Math.round(v * 10) / 10);
      const from = d > 0 && left < .05 ? Object.keys(cur).filter((k) => k !== id && cur[k] > 0).sort((a, b) => cur[b] - cur[a])[0] : null, add = d < 0 ? d : from ? Math.min(d, cur[from]) : Math.min(d, left);
      if (from) out[from] = tidy(cur[from] - add);
      out[id] = tidy(now + add);
      [id, from].forEach((k) => { if (k && !out[k]) delete out[k]; });
      return out;
    });
    const even = () => { const list = awards.map((a) => String(a.masuId)), each = Math.floor(1000 / list.length) / 10, out = {}; list.forEach((id, i) => { out[id] = i ? each : Math.round((100 - each * (list.length - 1)) * 10) / 10; }); put(out); };
    const bondText = expeditionFmt(bondTotal); // 1体に入る数の桁。増やしても「−」「＋」にくっつかないよう、欄の幅を先に決める
    const zero = free && !plan.todo ? zeroOf(alloc).length : 0;
    // 「まだ割合を決めていない分」と「上限で入らない分」は別の事なので、別の行で知らせる(r1226-059)
    const notes = !free ? [plan.rest > 0 && `みんな上限。${expeditionFmt(plan.rest)} は入りません`] : [plan.todo > 0 && `まだ決めていない ${expeditionFmt(plan.todo)}(＋の長押しで全部)`, plan.moved > 0 && `上限で入らない ${expeditionFmt(plan.moved)} は、ほかへ回す`, plan.left > 0 && `みんな上限。${expeditionFmt(plan.left)} は入りません`, zero > 0 && `編成の${zero}体が0%のまま。「＋」か「均等」で分けられる`];
    const allocRow = (m) => { const id = String(m.masu.id), gain = plan.gains[id] || 0, done = planned.get(id) || m.masu, r = { before: masuBondLevelInfo(m.masu), after: masuBondLevelInfo(done) }, pct = alloc[id] || 0, sum = expeditionFmt(gain), small = asNumber && sum.length <= 8 ? 'text-[13px]' : 'text-[11px]', stop = expeditionBondRoom(done, data.cap) <= 0, part = (v) => Math.max(0, Math.min(100, v.xpIntoLevel / v.xpForNext * 100)), from = part(r.before), to = part(r.after);
      return <div key={id} className={`row${free ? '' : ' auto'}`} data-expedition-alloc-row={id}><ExpeditionFace mon={m.mon}/><div className="min-w-0"><div className="truncate text-[13px] font-black">{m.name}<span className="ml-1 text-[11px] font-bold text-slate-400">{m.slot}</span></div><div className="whitespace-nowrap text-[11px] font-bold tabular-nums">Lv.{r.before.level}<span style={{ color: r.after.level > r.before.level ? '#fde047' : '#94a3b8' }}> → {r.after.level}</span></div>
          <div className="next" data-expedition-alloc-next aria-hidden="true"><i style={{ width: `${stop ? 100 : to}%`, background: stop ? '#64748b' : '#fde047' }}/>{!stop && r.after.level === r.before.level && <i style={{ width: `${from}%`, background: '#8a7a3a' }}/>}</div><div className={`whitespace-nowrap text-[10px] font-bold tabular-nums ${stop ? 'text-red-400' : 'text-slate-300'}`}>{stop ? '上限' : `次Lvまで ${expeditionFmt(r.after.xpForNext - r.after.xpIntoLevel)}`}</div></div>
        {free ? <><ExpeditionHold aria-label={`${m.name}を減らす`} disabled={!pct} onTap={() => change(id, -5)} onHold={() => change(id, -100)}>−</ExpeditionHold><div className="flex flex-col items-center whitespace-nowrap tabular-nums" data-expedition-alloc-value={`${pct}/${gain}`}><b className={`font-black ${asNumber ? small : 'text-[13px]'}`}>{asNumber ? sum : `${pct}%`}</b><small className="text-[11px] font-bold" style={{ color: '#cbd5e1' }}>{asNumber ? `${pct}%` : sum}</small></div><ExpeditionHold aria-label={`${m.name}を増やす`} disabled={pct >= 99.95} onTap={() => change(id, 5)} onHold={() => { if (used < 99.95) change(id, 100); }}>＋</ExpeditionHold></> : <b className="text-[13px] font-black tabular-nums">+{sum}</b>}</div>; };
    return page('alloc', <ExpeditionShell title="絆を分ける" back="受け取りへ戻る" onBack={() => setView('get')}><div className="al"><div>
      <SegSwitch style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }} items={[{ id: 'auto', label: 'おまかせ' }, { id: 'free', label: '自由' }]} value={free ? 'free' : 'auto'} onChange={(v) => { setFree(v === 'free'); if (v === 'free' && !Object.keys(alloc).length) even(); }}/>
      <div className="my-2 flex shrink-0 flex-wrap items-baseline justify-between gap-x-2"><div className="whitespace-nowrap"><span className="text-[11px] font-bold text-slate-300">{free ? '残り / 合計 ' : '合計 '}</span><b className="text-[16px] font-black tabular-nums">{free ? `${expeditionFmt(plan.rest)} / ` : ''}{expeditionFmt(bondTotal)}</b></div>
        {!free && <span className="text-[11px] font-bold text-slate-300">勇者 1・供 1/2・控え 1/4</span>}</div>
      {free && <div className="evn"><PlateButton thin onClick={even}>均等</PlateButton><PlateButton thin data-expedition-alloc-clear disabled={!used} onClick={() => put({})}>クリア</PlateButton><SegSwitch items={[{ id: 'p', label: '割合' }, { id: 'n', label: '数' }]} value={asNumber ? 'n' : 'p'} onChange={(v) => setAsNumber(v === 'n')}/></div>}
      {/* 自由は、割合を動かすたびに一覧が上下しないよう、案内の1行ぶんを空けておく。おまかせは詰める */}
      {(free || error || notes.some(Boolean)) && <div className="mb-2 text-[13px] font-black leading-5" data-expedition-alloc-note style={{ color: '#fde047', minHeight: 20 }}>{error || notes.filter(Boolean).map((t) => <div key={t} style={JA_LABEL_STYLE}>{jaWrap(t)}</div>)}</div>}{broke && <div className="mb-2"><ExpeditionSpent broke={broke}/></div>}</div>
      <div ref={listRef} onScroll={seeOut} className={`list ${SCREEN_PANEL_CLASS}`} data-expedition-alloc={free ? 'free' : 'auto'} style={{ '--xpv': `${Math.max(48, bondText.length * (asNumber && bondText.length <= 8 ? 7.8 : 6.8) + 4)}px` }}>{rows.map(allocRow)}
        {outAll.length > 0 && <><div ref={outRef} className="out" data-expedition-alloc-out={outAll.length}><h3 className="text-[13px] font-black">編成外のマスモン {outAll.length}体</h3><div className="flex items-center gap-2"><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="名前で探す" aria-label="名前で探す" enterKeyHint="search"/><SegSwitch items={[{ id: 'lv', label: 'Lv順' }, { id: 'room', label: '空き順' }]} value={order} onChange={setOrder}/></div></div>
          {outs.map(allocRow)}{!outs.length && <p className="py-3 text-center text-[11px] font-bold text-slate-300">見つかりません</p>}
          {!outSeen && <button type="button" className="more" data-expedition-alloc-more onClick={() => { const list = listRef.current; list.scrollTo({ top: list.scrollTop + outRef.current.getBoundingClientRect().top - list.getBoundingClientRect().top - 8, behavior: 'smooth' }); }}>▼ 編成外のマスモン {outAll.length}体</button>}</>}</div>
      <div className="foot mt-2 shrink-0"><PlateButton wide data-expedition-claim disabled={busy || (free && plan.rest > 0)} onClick={() => receive({ difficulty: diff, loops: count, policy, free, alloc })}>受け取る</PlateButton></div></div></ExpeditionShell>);
  }
  const step = max >= 50 ? 10 : 1, row = (src, name, v) => <div className="rw" key={name}><GameIcon src={src} size={28}/><span className="text-[13px] font-bold">{name.split('|').map((x, i) => <React.Fragment key={x}>{i > 0 && <wbr/>}{x}</React.Fragment>)}</span><b className="text-[16px] font-black tabular-nums">+{expeditionFmt(v)}</b></div>, rest = diff ? Math.max(0, (1 - ((state.pool[diff]?.laps || 0) % 1)) * expeditionPace(state, diff)) : 0;
  // 横の画面のごほうびは2列。桁が増えて名前と並ばない時は、旅の記録と同じく絵と数だけにする(名前は読み上げに残す)
  const digits = (...v) => Math.max(...v.map((x) => expeditionFmt(x).length)), long = digits(got.xp, bondTotal) + digits(got.gold, got.psyche) > 17;
  // 欄が空・0 のあいだは、見せる数だけ0にする(受け取る計算の got は変えない)
  const see = countGuard.short ? (() => 0) : (v) => v;
  return page('get', <ExpeditionShell title="遠征" back={back} onBack={onClose} right={help}><div className="cols"><ExpeditionScene team={team} onEdit={openEdit}><div className="num"><div className="lead text-[11px] font-bold text-slate-200">{sample ? 'たまった旅(見本)' : 'たまった旅'}</div><div className="font-black leading-none tabular-nums" style={{ fontSize: 38, color: '#fde047' }} data-expedition-laps={max}>{expeditionFmt(max)}<span style={{ fontSize: 16 }}>周ぶん</span></div><div className="mt-1 text-[13px] font-black">{max ? `遊んだ時間 ${expeditionTimeText(state.since.ms)}` : `あと ${expeditionPaceText(Math.max(1000, rest))}で1周ぶん`}</div>{max > 0 && state.since.songLaps > 0 && <div className="text-[11px] font-bold text-slate-200" data-expedition-song-laps>曲・カードなど +{expeditionFmt(state.since.songLaps)}周ぶん</div>}</div></ExpeditionScene>
    <div className="side">
      <div className="flex items-center gap-2"><PlateButton thin className="pm" aria-label="減らす" disabled={count <= 1} onClick={() => setLoops(Math.max(1, count - step))}>−</PlateButton><div className="flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap text-[13px] font-black"><CountInput value={count} max={max} min={max > 0 ? 1 : 0} onChange={setLoops} onShort={countGuard.onShort} unit="周ぶん" label="受け取る周の数" className="w-full max-w-[96px]" dataAttrs={{ 'data-expedition-count': '' }}/>周ぶん</div><PlateButton thin className="pm" aria-label="増やす" disabled={count >= max} onClick={() => setLoops(Math.min(max, count + step))}>＋</PlateButton><PlateButton thin disabled={count >= max} onClick={() => setLoops(null)}>全部</PlateButton></div>
      <SegSwitch style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }} items={EXPEDITION_POLICIES} value={policy} onChange={setPolicy} data-expedition-policy=""/>
      <section className={SCREEN_PANEL_CLASS}><div className={`rws${long ? ' one' : ''}${got.shard > 0 ? ' five' : ''}`}>{row(EXPEDITION_ITEM.xp, 'ブリーダー|経験値', see(got.xp))}{row(EXPEDITION_ITEM.gold, 'ダイヤ', see(got.gold))}{row(EXPEDITION_ITEM.bond, '絆経験値|(合計)', see(bondTotal))}{row(EXPEDITION_ITEM.psyche, '虹のプシュケー', see(got.psyche))}{got.shard > 0 && row(EXPEDITION_ITEM.shard, '勇者の証片', see(got.shard))}</div>{!countGuard.short && (broke || brokeAll) && <div className="brks mt-1"><ExpeditionSpent broke={broke}/><ExpeditionSpent all broke={brokeAll}/></div>}</section>
      <div className="dfr">{diffCard}{diff && <PlateButton thin data-expedition-retrial disabled={!data.ready || !ids.length} onClick={() => { const r = api.trial(diff); if (r) setError(r); }}>力だめし</PlateButton>}</div>
      {(error || countGuard.note) && <p data-expedition-count-note={countGuard.note ? '' : undefined} role="alert" className="text-center text-[11px] font-bold text-red-400">{countGuard.note ? '1周以上を入れてください' : error}</p>}
      <div className="go2 xpb">{state.total.trips > 0 && <PlateButton thin wide data-expedition-same disabled={busy || !max} onClick={receiveAll}>全部受け取る</PlateButton>}
        <PlateButton wide data-expedition-next disabled={busy || !count} {...countGuard.press} onClick={countGuard.guard(() => { setError(''); if (bondTotal > 0) setView('alloc'); else void receive({ difficulty: diff, loops: count, policy }); })}>{bondTotal > 0 ? '絆を分ける ▶' : '受け取る'}</PlateButton></div>
    </div></div>
    {picker}
  </ExpeditionShell>);
};
// ホームの札のそばに、1回だけ出す吹き出し。窓ではないので、ほかの所はそのまま押せる。押すと遠征が開き、10秒たつか、ほかの画面へ行くと消える
//   窓には重ねない(2026-12-25 r1223-789)。起動の告知が出た起動と、出す時に窓が開いていた起動では、次の起動に回す(onHold)。
//   フレンド申請・ログインボーナス・助手のひとことの窓は、閉じるのを待って、少し後に同じ起動で出す
const EXPEDITION_HINT_MS = 10000, EXPEDITION_HINT_WAIT_MS = 2500;
const ExpeditionHomeHint = ({ assistant, onShown, onOpen, onGone, onHold }) => {
  const [at, setAt] = useState(null), line = quickGuideLine(assistant.id, 'x.home');
  useEffect(() => {
    const place = () => { if (document.querySelector('.mh-msheet, [role="dialog"][aria-modal="true"]')) { onHold(); return; } const el = document.querySelector('[data-expedition-chip]'), r = el && el.dataset.quickAnywhereSpot !== 'hidden' ? el.getBoundingClientRect() : null; setAt(r && r.width > 0 ? { top: r.top, bottom: r.bottom, right: window.innerWidth - r.right, next: window.innerWidth - r.left, side: window.innerWidth > window.innerHeight } : null); };
    let again = null; const first = setTimeout(() => { place(); again = setInterval(place, 800); }, EXPEDITION_HINT_WAIT_MS);
    return () => { clearTimeout(first); clearInterval(again); };
  }, []);
  const shown = !!at;
  useEffect(() => { if (!shown) return undefined; const seen = setTimeout(onShown, QUICK_GUIDE_SEEN_AFTER_MS), gone = setTimeout(onGone, EXPEDITION_HINT_MS); return () => { clearTimeout(seen); clearTimeout(gone); }; }, [shown]);
  if (!at || !line) return null;
  const tail = { position: 'absolute', width: 12, height: 12, background: '#fff7e6', border: `2px solid ${assistant.accent}`, transform: 'rotate(45deg)', borderRight: 0, borderBottom: 0 };
  return <button type="button" data-expedition-hint onClick={onOpen} className="fixed z-[70] flex items-center gap-2 rounded-xl p-2 text-left active:translate-y-px" style={{ width: 208, background: '#fff7e6', border: `2px solid ${assistant.accent}`, color: '#3b2a14', ...(at.side ? { top: Math.max(8, at.top - 6), right: at.next + 12 } : { top: at.bottom + 12, right: Math.max(8, at.right) }) }}>
    <i aria-hidden="true" style={at.side ? { ...tail, right: -8, top: 20, transform: 'rotate(135deg)' } : { ...tail, top: -8, right: 34 }}/>
    <AssistantFace who={assistant} size={44} accent={assistant.accent} expression={line.e}/><span className="min-w-0 flex-1 text-[13px] font-black leading-snug" style={JA_WRAP_STYLE}>{jaWrap(line.t)}</span>
  </button>;
};
// 力だめしの間、戦いの画面に出す小さな帯
const ExpeditionTrialBar = ({ laps, onStop }) => windowOnTop(<><style>{EXPEDITION_CSS}</style><div className="xpd-trial" data-expedition-trial={laps} role="status"><b className="text-[13px] font-black">力だめし</b><span aria-label={`${laps}周終わった`}>{[0, 1, 2].map((i) => <i key={i} className={i < laps ? 'on' : ''}/>)}</span><ChipButton onClick={onStop}>やめる</ChipButton></div></>);
