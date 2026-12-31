// ===== モンヒロサクセスの「技の伝授」(2026-12-31 社長「技伝授とかもされたあととかわかるようになってる？」「されたときも演出弱くて目立ってない気がする」) =====
//   覚えた時   … MsxTeachShow: 教える側が手本を見せる → 技の名前 → 育てるモンスターが同じ技を出す → 覚えた! のボード。押すと次へ進む
//   だめだった時 … MsxTeachNo: わけと、代わりに上がった熟練を1枚で見せる
//   あと         … MsxTechFace(教えてくれたモンスターの顔の印)・MsxTechTaught(くわしい画面の「受け継いだ技」の欄)
//   だれから教わったかは、芯の s.techBy(data/monhero-success.js の noteTeacher)。見せるだけで、計算・保存・ランキングへ送る中身には触らない
//   舞台は試合と同じ MsxBoutStage(56-monsuc-boutfx-stage.jsx)。出せない端末・動きを減らす設定では、立ち絵のまま進む

// 技 id → 教えてくれた相手 { sp, nm, cl, t }。前の版で教わった技は、元の種(techFrom)だけ分かる
const msxTeacherOf = (by, from, id) => { const b = msxIsObj(by) && msxIsObj(by[id]) ? by[id] : null; if (b && typeof b.sp === 'string') return b; const f = msxIsObj(from) ? from[id] : null; return typeof f === 'string' ? { sp: f, nm: '' } : null; };
const msxTeacherName = (b) => (!b ? '' : b.nm && b.nm !== b.sp ? b.nm : msxMonName(b.sp));
const MsxTechFace = ({ b, className = '' }) => (b ? <span className={`msx-tfc ${className}`} data-msx-tech-by={b.sp} role="img" aria-label={`${msxTeacherName(b)}から受け継いだ技`}><MsxMonFace species={b.sp} colors={b.cl}/></span> : null);
// くわしい画面の「受け継いだ技」。種類のちがうモンスターから教わった技は、下の技の表(そのモンスターの種類の技だけ)に出ないので、ここにまとめて出す
function MsxTechTaught({ list, by, from, on, onPick }) {
  if (!list.length) return null;
  return <div className="msx-tby" data-msx-taught={list.length}><style>{MSX_TEACH_CSS}</style><div className="cap">受け継いだ技</div><div className="ls">{list.map((t) => { const b = msxTeacherOf(by, from, t.id); return (
    <button type="button" key={t.id} className={on === t.id ? 'on' : ''} aria-pressed={on === t.id} data-msx-taught-tech={t.id} onClick={() => onPick(t.id)}><span className={`tki${t.kind === 'wise' ? ' wise' : ''}`} aria-hidden="true"><MsxSkillArt t={t} uid="tby"/></span><MsxTechFace b={b}/><span className="n"><span className="nm">{msxTechNm(t.name)}</span><small>{msxTeacherName(b)}から</small></span></button>); })}</div></div>;
}

const MSX_TEACH_ART = Object.freeze({ post: 'images/success/teach/post.webp', scroll: 'images/success/teach/scroll.webp' });
const MSX_TEACH_SE = Object.freeze({ scroll: 'audio/se-x-festival-scroll.mp3', learn: 'audio/se-x-festival-learn.mp3' }); // 巻物が開く・覚えた!(2026-12-31 社長の OK・r1226-729)
const MSX_TEACH_AT = ['meet', 'show', 'name', 'try', 'got'];
function MsxTeachShow({ run, m, o, onDone }) {
  const s = run.s, SUC = msxSuc && msxSuc.SUC, id = o.taught, b = msxTeacherOf(s.techBy, s.techFrom, id) || { sp: m.species, nm: m.name, cl: m.colors };
  const mine = SUC.techOfRun ? SUC.techOfRun(s, id) : SUC.techsOf(s.species).find((x) => x.id === id), shown = (b.t && SUC.techsOf(m.species).find((x) => x.id === b.t)) || mine;
  const me = run.nick || msxMonName(s.species), pal = msxTeacherName(b), calm = typeof msxFxCalm === 'function' && msxFxCalm();
  const [at, setAt] = useState(calm ? 4 : 0), [live, setLive] = useState(null), [size, setSize] = useState([0, 0]), box = useRef(null); const k = MSX_TEACH_AT[at];
  React.useLayoutEffect(() => { const el = box.current; if (!el) return undefined; const fit = () => setSize((q) => (q[0] === el.clientWidth && q[1] === el.clientHeight ? q : [el.clientWidth, el.clientHeight])); fit(); if (typeof ResizeObserver === 'undefined') return undefined; const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect(); }, []);
  // 舞台の台本: 教える側(A0)と、けいこの的(B)→ 教える側の技 → 育てるモンスター(A1)と替わる → 同じ技 → 立つ。技はどれも的に当てる(教える側と育てる側は、たがいに当てない)
  const d = Math.max(1, Math.min(3, Array.isArray(mine && mine.dist) && Number.isInteger(mine.dist[0]) ? mine.dist[0] : 1)); // 零の技も1つ離して、的と重ねない
  const log = useMemo(() => { const base = { r: 1, d, ga: 50, gb: 50 }, hit = (i, t) => ({ ...base, ev: 'tech', side: 'A', i, ti: 0, move: t.id, name: t.name, kind: t.kind, p: 70, hit: true, guarded: false, crit: false, dmg: 60 + (Number(t.rank) || 1) * 45, foeHp: 900 }); return [{ ...base, ev: 'stand', aHp: [1000, 1000], bHp: [1000], aMoves: [[shown], [mine]], bMoves: [[]] }, hit(0, shown), { ...base, ev: 'swap', side: 'A', i: 1 }, hit(1, mine), { ...base, ev: 'rest' }]; }, []);
  const frames = useMemo(() => ambwFramesOf(log), [log]), teams = useMemo(() => ({ A: { members: [[m.species, pal, m.colors], [s.species, me, run.colors]].map(([species, name, cl]) => ({ species, name, colors: Array.isArray(cl) ? cl.slice() : [] })) }, B: { members: [{ species: 'Monol', name: '', src: MSX_TEACH_ART.post, plain: true }] } }), []);
  const opt = msxFxStageOpt(), stage = !calm && !!opt && msxBoutOn() && live !== false, on = stage && live === true;
  const row = (pos) => { const e = log[pos]; if (e.ev !== 'tech') return { e, fx: {}, hitMs: 0, total: 900, tier: 1 }; const mk = monsucMotionKind(teams.A.members[e.i].species, msaTechInfo(log, e)), f0 = msaFxOf(log, e, false, 1), fx = { ...f0, cut: 0, pre: f0.pre - f0.cut }; /* 試合の大技の帯(カットイン)は出さないので、その間を詰める */ return { e: { ...e, motionKind: mk }, fx, hitMs: fx.pre + msaMotionMs(mk).hit, total: Math.round(msaStepMs(e, teams[e.side], false, log, 1, monsucMotionKind)) - f0.cut, tier: 2 }; };
  const now = row(at), go = (n) => setAt((q) => Math.max(q, n));
  useEffect(() => { // 舞台がそろうまでは、向かい合った幕のまま待つ(3.2秒で待つのをやめて、立ち絵で進む)
    if (at >= 4) return undefined; const ms = at === 0 ? (on ? 1500 : stage ? 3200 : 1500) : at === 2 ? 1700 : on ? now.total : 1500;
    const t = setTimeout(() => { if (at === 0 && stage && !on) setLive(false); go(at + 1); }, ms); return () => clearTimeout(t);
  }, [at, on, stage]);
  msxUseTimedSe(calm ? [] : k === 'meet' ? [['actTag', 60]] : [], [at]);
  useEffect(() => { if (!calm && SuccessSound.preloadFiles) SuccessSound.preloadFiles(Object.values(MSX_TEACH_SE)); }, []);
  useEffect(() => { const f = k === 'name' ? MSX_TEACH_SE.scroll : k === 'got' ? MSX_TEACH_SE.learn : ''; if (f && SuccessSound.isActive()) SuccessSound.seFile(f); }, [at]);
  const press = (e) => { e.stopPropagation(); if (at >= 4) onDone(); else go(4); };
  const body = (sp, colors) => (Array.isArray(colors) && colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? <DyedMonsterImage baseId={sp} src={msxMonImg(sp)} masuColors={colors} alt="" draggable={false}/> : <img src={msxMonImg(sp)} alt="" draggable={false} style={monsterArtStyle(msxMonImg(sp))}/>);
  return (
    <div ref={box} className={`teach at-${k}${on ? ' on' : ''}${calm ? ' calm' : ''}`} data-msx-teach={k} onClick={press}><style>{MSX_EN_CSS}{MSX_TEACH_CSS}</style>
      <div className="bg"><img src="images/success/bout/thumb/debut.webp" alt=""/><MsxBoutScene venue="debut" still/></div><i className="sh"/>
      {stage && size[0] > 40 ? <div className="msa-stage tstage"><MsxBoutStage venue="debut" log={log} frames={frames} pos={Math.min(at, 4)} teams={teams} e={now.e} fx={now.fx} hitMs={now.hitMs} total={now.total} tier={now.tier} w={size[0]} h={size[1]} light={opt.light} shake={opt.shake} sound crowd={false} onLive={setLive}/></div> : null}
      <div className="pl"><div className="pal"><i/>{body(m.species, m.colors)}</div><div className="po"><i/><img src={MSX_TEACH_ART.post} alt="" draggable={false}/></div><div className="me"><i/>{body(s.species, run.colors)}</div></div>
      {k === 'meet' ? <div className="tt"><b>技の伝授</b></div> : null}
      {k === 'show' || k === 'try' ? <div className={`ln ${k}`} key={k}><MsxMonFace species={k === 'show' ? m.species : s.species} colors={k === 'show' ? m.colors : run.colors}/><span>{k === 'show' ? <>{pal}が<wbr/>手本を見せる</> : <>{me}も<wbr/>やってみる!</>}</span></div> : null}
      {k === 'name' ? <div className="nmv"><img src={MSX_TEACH_ART.scroll} alt="" draggable={false}/><small>{pal}の技</small><b className={shown.name.length > 8 ? 'long' : ''}>{msxTechNm(shown.name)}</b></div> : null}
      {k === 'got' ? <div className="gt"><i className="ray" aria-hidden="true"/><div className="pair"><div className="me">{body(s.species, run.colors)}</div><div className="pal">{body(m.species, m.colors)}</div></div>
        <div className="bd"><span className={`tki${mine.kind === 'wise' ? ' wise' : ''}`}><MsxSkillArt t={mine} uid="teach"/></span><MsxTechFace b={b}/><div><small>{pal}から受け継いだ</small><b className={mine.name.length > 8 ? 'long' : ''}>{msxTechNm(mine.name)}</b><em>{mine.kind === 'wise' ? 'かしこさの技' : 'ちからの技'}</em></div></div>
        <MsxEnWord k="learn"/>{calm ? null : <MsxEnFx bursts={MSX_TEACH_FX}/>}</div> : null}
      <span className="tap" aria-hidden="true">▼</span>
    </div>
  );
}
const MSX_TEACH_FX = [[120, 'spark', 0.5, 0.36, 40], [260, 'paper', 0.1, 0.6, 30], [260, 'paper', 0.9, 0.6, 30]];

// 覚えられなかった時。わけは芯の out.teach.why(前の形の育成は、編成のモンスターと覚えた数から分かる分だけ)
const msxTeachNo = (s, m, o) => {
  const SUC = msxSuc && msxSuc.SUC, tc = o.teach || {}, w = tc.want && SUC && SUC.techsOf(m.species).find((x) => x.id === tc.want);
  if (m.kind === 'base' || tc.why === 'base') return { h: 'まだ教えられる技がない', t: 'ベースモンは、技を教えることができません。育てたマスモンを編成に入れると、技を教えてくれます。' };
  if (tc.why === 'known') return { h: 'もう覚えている技だった', t: `教えようとした技${w ? `「${w.name}」` : ''}は、もう覚えていました。`, w };
  if (tc.why === 'full' || (SUC && s.techs.length >= (SUC.TECH_MAX || 99))) return { h: '技がいっぱいだった', t: 'これ以上、新しい技を覚えられません。' };
  return { h: '教えられる技がなかった', t: '新しく覚えられる技を持っていませんでした。' };
};
const MsxTeachNo = ({ s, m, o }) => { const n = msxTeachNo(s, m, o); return <div className="teach-no" data-msx-teach="no"><style>{MSX_TEACH_CSS}</style><span className="fc"><MsxMonFace species={m.species} colors={m.colors}/></span><div><b>{n.h}</b><p style={JA_WRAP_STYLE}>{jaWrap(n.t)}</p><em>いっしょに復習して、覚えている技の熟練 +10</em></div></div>; };

const MSX_TEACH_CSS = `
.msx .msx-tev .teach{position:absolute;inset:0;z-index:8;overflow:hidden;isolation:isolate;cursor:pointer;color:#fff;background:#2a1420}
.teach>.bg{position:absolute;inset:0;width:100%;height:100%;}.teach>.bg>*{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 80%}.teach>.bg>canvas{animation:enFlash .3s linear .3s reverse both}/* 会場の絵がそろうまでは、下の小さい絵を見せる(黒い画面を出さない) */.teach>.sh{position:absolute;inset:0;background:radial-gradient(90% 60% at 50% 62%,#0000 30%,#0b0716a8),linear-gradient(#0b0716c0,#0b071600 34%)}
.teach .tstage{position:absolute;inset:0;opacity:0}.teach.on:not(.at-meet) .tstage{opacity:1;transition:opacity .25s}.teach.at-got .tstage{visibility:hidden}.teach .tstage :is(.mbx-num,.mbx-band,.mbx-ko){display:none}
.teach .pl{position:absolute;inset:0}.teach.on:not(.at-meet) .pl,.teach.at-got .pl{display:none}.teach .pl>div{position:absolute;bottom:20%;width:37%;aspect-ratio:1}.teach .pl .pal{left:0;animation:thL .5s cubic-bezier(.2,.9,.3,1.1) both}.teach .pl .me{right:0;animation:thR .5s cubic-bezier(.2,.9,.3,1.1) .12s both}.teach .pl .po{left:37%;width:26%;aspect-ratio:440/530;bottom:21%;animation:enUp .4s ease-out both}
.teach .pl i{position:absolute;left:14%;right:14%;bottom:-3%;height:9%;border-radius:50%;background:radial-gradient(closest-side,#000a,#0000)}.teach .pl :is(img,canvas),.teach .pair :is(img,canvas){position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%}
@keyframes thL{from{opacity:0;transform:translateX(-90%)}to{opacity:1;transform:none}}@keyframes thR{from{opacity:0;transform:translateX(90%)}to{opacity:1;transform:none}}
.teach.at-show:not(.on) .pl .pal,.teach.at-try:not(.on) .pl .me{animation:thGo .7s ease-in-out .3s both}@keyframes thGo{0%,100%{transform:none}30%{transform:translateY(4%) scale(1.06,.94)}60%{transform:translateY(-12%) scale(1.04)}}
.teach .tt{position:absolute;left:0;right:0;top:9%;text-align:center;z-index:3}.teach .tt b{display:inline-block;padding:14px 34px 16px;border:16px solid;border-image:var(--k-board) 40 fill/18px stretch;font-size:min(34px,9vw);line-height:1.1;letter-spacing:.06em;color:#5a2408;animation:enWord .5s cubic-bezier(.3,.9,.4,1) .25s both}
.teach .ln{position:absolute;z-index:4;left:10px;right:10px;bottom:12px;min-height:62px;display:flex;align-items:center;gap:10px;padding:0 18px 0 4px;border:11px solid;border-image:var(--k-talk) 44 fill/15px stretch;color:#3b2010;font-size:16px;font-weight:900;line-height:1.35;animation:enUp .3s ease-out both}.teach .ln :is(img,canvas){flex:none;width:46px!important;height:46px!important;border-radius:50%;object-fit:cover;background:#fde9b8;border:2px solid #b3702a}.teach .ln.show{flex-direction:row-reverse;padding:0 4px 0 18px;text-align:right}.teach .ln span{flex:1;word-break:keep-all}
.teach .nmv{position:absolute;z-index:4;left:50%;top:9%;width:min(98%,470px);aspect-ratio:1000/433;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;filter:drop-shadow(0 8px 6px #0007)}.teach .nmv>img{position:absolute;inset:0;width:100%;height:100%;animation:thScr .42s cubic-bezier(.2,.9,.3,1.1) both}@keyframes thScr{from{opacity:0;transform:scaleX(.16)}30%{opacity:1}to{opacity:1;transform:none}}
.teach .nmv small{position:relative;font-size:14px;font-weight:900;color:#8a4a14;animation:enUp .25s ease-out .3s both}.teach .nmv b{position:relative;max-width:76%;text-align:center;font-size:min(38px,9.6vw);line-height:1.12;font-weight:900;color:#7a1c10;-webkit-text-stroke:5px #fff6dc;paint-order:stroke fill;word-break:keep-all;animation:enWord .45s cubic-bezier(.3,.9,.4,1) .34s both}.teach .nmv b.long{font-size:min(27px,6.8vw)}
.teach .gt{position:absolute;inset:0;z-index:4;background:radial-gradient(80% 50% at 50% 40%,#ffb84a66,#0b071600),linear-gradient(#3a1420e6,#5a2414d0 50%,#1c0a0cf0);overflow:hidden}.teach .gt .ray{position:absolute;left:50%;top:38%;width:640px;height:640px;margin:-320px 0 0 -320px;background:url(${MSX_EN_RAY}) center/100% 100%;animation:enSpin 26s linear infinite}
.teach .pair{position:absolute;left:0;right:0;top:20%;bottom:35%}.teach .pair>div{position:absolute;bottom:0;height:100%;aspect-ratio:1;max-width:62%}.teach .pair .me{left:32%;transform:translateX(-50%);height:96%;z-index:2}.teach .pair .me>*{animation:enJoy 1.35s ease-in-out .3s infinite;transform-origin:50% 100%}.teach .pair .pal{left:74%;transform:translateX(-50%);height:78%}
.teach .gt>.en-w{--c:translateX(-50%);position:absolute;z-index:3;left:50%;top:3%;width:min(74%,330px,40vh);transform:translateX(-50%);animation:enWord .5s cubic-bezier(.3,.9,.4,1) .1s both}
.teach .bd{position:absolute;z-index:5;left:10px;right:10px;bottom:4%;min-height:124px;display:flex;align-items:center;gap:12px;padding:2px 6px;border:16px solid;border-image:var(--k-board) 40 fill/18px stretch;color:#3b2010;animation:enUp .45s cubic-bezier(.3,1.3,.5,1) .35s both}.teach .bd>.tki{width:76px;height:76px}.teach .bd>div{flex:1;min-width:0}.teach .bd small{display:block;font-size:13px;font-weight:900;color:#8a4a14}.teach .bd div b{display:block;font-size:23px;line-height:1.2;font-weight:900;word-break:keep-all}.teach .bd div b.long{font-size:18px}.teach .bd em{display:block;margin-top:3px;font-style:normal;font-size:12px;font-weight:800;color:#6a4a24}.teach .bd .msx-tfc{left:50px;right:auto;bottom:auto;top:calc(50% + 6px);width:44px;height:44px;border-width:3px}.teach .bd>div{padding-left:10px}
.tki{position:relative;flex:none;display:block;border-radius:12px;overflow:hidden;background:linear-gradient(#ffe9a8,#e0962a);border:3px solid #7a3a10;box-sizing:border-box}.tki.wise{background:linear-gradient(#d2ffd8,#3fae62)}.tki .tg-g{display:none}.tki>.tg-img{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;object-fit:cover}
.teach .tap{position:absolute;z-index:6;right:22px;bottom:16px;font-size:12px;color:#c2571a;animation:tevTap 1s ease-in-out infinite}.teach:not(.at-got) .tap{display:none}
.msx .msx-tev .teach-no{position:absolute;z-index:5;left:10px;right:10px;bottom:10px;display:flex;align-items:center;gap:10px;padding:0 6px;border:14px solid;border-image:var(--k-board) 40 fill/16px stretch;color:#3b2010;animation:enUp .35s ease-out both}.teach-no .fc{position:relative;flex:none;width:62px;height:62px;border-radius:50%;overflow:hidden;background:#fde9b8;border:2px solid #b3702a;box-sizing:border-box}.teach-no .fc :is(img,canvas){position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:cover}.teach-no>div{flex:1;min-width:0}.teach-no b{display:block;font-size:17px;font-weight:900}.teach-no p{margin:3px 0 5px;font-size:12.5px;font-weight:800;line-height:1.5}.teach-no em{display:inline-block;font-style:normal;font-size:13px;font-weight:900;color:#1f6b3a}
/* 教えてくれたモンスターの顔の印 */
.msx-tfc{position:absolute;right:1px;bottom:1px;z-index:3;width:21px;height:21px;border-radius:50%;overflow:hidden;background:#fff3cf;border:2px solid #ffd23a;box-shadow:0 0 0 1px #4a1c06}.msx-tfc :is(img,canvas){position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:cover;display:block}
.msx-tby{margin:0 0 8px}.msx-tby .cap{font-size:13px;font-weight:900;color:#ffe6ac;margin:0 2px 4px}.msx-tby .ls{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.msx-tby button{position:relative;display:flex;align-items:center;gap:7px;min-width:0;min-height:56px;padding:0 2px;border:9px solid;border-image:var(--k-board) 40 fill/11px stretch;background:none;color:#3b2010;text-align:left}.msx-tby button.on{outline:3px solid #ffd23a;outline-offset:-2px;border-radius:10px}.msx-tby button .tki{width:46px;height:46px;border-width:2px;border-radius:9px}.msx-tby button .n{flex:1;min-width:0;padding-left:6px}.msx-tby button .n .nm{display:block;font-size:14px;line-height:1.2;font-weight:900;color:#3b2010;word-break:keep-all;overflow-wrap:anywhere}.msx-tby button .n small{display:block;margin-top:2px;font-size:11px;font-weight:800;line-height:1.2;color:#7a4a1c;word-break:keep-all;overflow-wrap:anywhere}.msx-tby button .msx-tfc{left:29px;right:auto;bottom:-3px;width:27px;height:27px}
@media (max-height:620px),(max-width:350px){.teach .ln{min-height:46px;bottom:4px;font-size:13px;border-width:8px;padding:0 8px 0 2px}.teach .ln.show{padding:0 2px 0 8px}.teach .ln wbr{display:none}.teach .ln :is(img,canvas){width:34px!important;height:34px!important}.teach .bd{min-height:96px}.teach .bd>.tki{width:58px;height:58px}.teach .bd .msx-tfc{left:38px;width:34px;height:34px}.teach .pair{top:22%;bottom:38%}}
@media (prefers-reduced-motion:reduce){.teach *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
