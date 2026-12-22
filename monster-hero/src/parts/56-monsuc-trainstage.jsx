// ===== モンヒロサクセスのトレーニングを選ぶ画面・舞台の形(見本・2026-12-22 社長「モンサクもクオリティー上げようか」) =====
// 景色を画面いっぱいに敷き、育てている子を主役に大きく立たせ、集まった仲間は札の一覧でなく絵のまま周りに立つ。
// 能力の列とトレーニングの丸は同じ6列だったので1本ずつにまとめた。数字・計算・選び方・決めるボタンは今までの画面の物をそのまま受け取る。
// 何も保存しない。公開の印 RELEASE_FLAGS.monsucTrainStage(偽)の後ろ。見本を撮るときだけ window.__MSX_TR2 = true
const msxTr2On = () => (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucTrainStage === true) || (typeof window !== 'undefined' && window.__MSX_TR2 === true);
// 仲間の立ち位置(先頭ほど手前・タッグの子から順に入る)。x=真ん中 / b=足元 / h=背の高さ(どれも舞台に対する %)
const MSX_TR2_SPOT = Object.freeze([
  { x: 17, b: 7, h: 26, z: 5 }, { x: 83, b: 7, h: 26, z: 5 },
  { x: 12, b: 38, h: 18, z: 2 }, { x: 88, b: 38, h: 18, z: 2 },
  { x: 27, b: 59, h: 14, z: 1 }, { x: 73, b: 59, h: 14, z: 1 },
  { x: 8, b: 66, h: 13, z: 0 }, { x: 92, b: 66, h: 13, z: 0 },
]);
const MSX_TR2_CSS = `
.msx .tr2{flex:1 1 0;min-height:0;position:relative;display:flex;flex-direction:column}
.msx .tr2>*{position:relative;flex:none}
.msx .tr2>.tr2-bg{position:absolute;inset:0;overflow:hidden}
.msx .tr2-bg img{position:absolute;left:0;bottom:0;width:100%;height:122%;object-fit:cover;object-position:50% 60%}
.msx .tr2-bg::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,#0f0d24d9 0,#0f0d2400 21%,#0f0d2400 60%,#0f0d24b3 74%,#0f0d24f2 100%)}
.msx .tr2 .tr2-pow{position:absolute;right:12px;top:-41px;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 2px 0 8px;font-size:11px;color:#e2e8f0;text-align:right;line-height:1.15}
.msx .tr2 .tr2-pow b{font-size:20px;color:#fde047;font-variant-numeric:tabular-nums;text-shadow:0 2px 0 #0008}
.msx .tr2-hud{position:relative;display:flex;align-items:center;gap:10px;padding:0 12px}
.msx .tr2-left{flex:none;text-align:center;line-height:1;font-size:11px;color:#fff;text-shadow:0 1px 0 #000}
.msx .tr2-left small{font-size:11px}
.msx .tr2-left b{display:block;font-size:34px;line-height:.95;color:#fff;-webkit-text-stroke:5px #1d1740;paint-order:stroke fill;font-variant-numeric:tabular-nums}
.msx .tr2-bars{flex:1;min-width:0;display:grid;gap:5px}
.msx .tr2-bar{display:grid;grid-template-columns:52px 1fr 66px;align-items:center;gap:6px;font-size:11px;font-weight:900;text-shadow:0 1px 0 #000,0 0 3px #000}
.msx .tr2-bar .t{height:12px;border-radius:4px;background:#0f0d24;border:2px solid #0f0d24;position:relative;overflow:hidden}
.msx .tr2-bar .t i{position:absolute;left:0;top:0;bottom:0;background:var(--b);box-shadow:inset 0 3px 0 #ffffff59}
.msx .tr2-bar .t u{position:absolute;top:0;bottom:0;background:var(--u)}
.msx .tr2-bar .n{text-align:right;font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums}
.msx .tr2-bar .n em{font-style:normal;color:var(--e,#fde047);font-size:16px}
.msx .tr2-buff{padding:4px 12px 0;display:flex;flex-wrap:wrap;gap:4px}
.msx .tr2>.tr2-st{flex:1 1 0;min-height:0;touch-action:pan-y}
.msx .tr2-me{position:absolute;left:50%;bottom:5%;height:58%;aspect-ratio:1;transform:translateX(-50%);z-index:3}
.msx .tr2-me .mon{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.msx .tr2-me .sd,.msx .tr2-cm .sd{position:absolute;left:18%;right:18%;bottom:-2%;height:9%;border-radius:50%;background:radial-gradient(ellipse,#000b 0,#0000 70%)}
.msx .tr2-cm{position:absolute;aspect-ratio:1;transform:translateX(-50%);padding:0;background:none}
.msx .tr2-cm::before{content:'';position:absolute;inset:-4px;min-width:44px;min-height:44px}
.msx .tr2-cm .im{position:absolute;inset:0}
.msx .tr2-cm .im img,.msx .tr2-cm .im canvas{width:100%;height:100%;object-fit:contain;object-position:50% 100%}
.msx .tr2-cm .lb{position:absolute;left:50%;top:100%;transform:translate(-50%,-6px);display:grid;gap:2px;justify-items:center;font-size:11px;line-height:1.1;font-weight:900;white-space:nowrap;color:#fff}
.msx .tr2-cm .lb b{background:#0f0d24e6;border-radius:4px;padding:2px 6px}
.msx .tr2-cm .lb i{display:block;width:38px;height:5px;background:#0f0d24;border:1px solid #0f0d24;border-radius:2px;overflow:hidden}
.msx .tr2-cm .lb i u{display:block;height:100%;background:#f9a8d4}
.msx .tr2-cm.tag .lb b{font-size:13px;color:#422006;background:linear-gradient(180deg,#fff3a3 0 48%,#fbbf24 48% 100%);border:2px solid #7c2d12;box-shadow:0 2px 0 #7c2d12;transform:rotate(-3deg)}
.msx .tr2-cm .ray{position:absolute;left:-22%;right:-22%;bottom:-13%;height:44%}
.msx .tr2-inf{display:flex;align-items:center;gap:8px;padding:0 12px;min-height:32px;font-size:13px;font-weight:900;text-shadow:0 1px 0 #000,0 0 3px #000}
.msx .tr2-inf b{font-size:20px;color:#fde047;font-variant-numeric:tabular-nums}
.msx .tr2-inf button{margin-left:auto;min-height:32px;position:relative;font-size:11px;font-weight:900;color:#fff;background:#2b3348;border:1px solid #64748b;box-shadow:0 2px 0 #0f172a;border-radius:8px;padding:0 10px}
.msx .tr2-inf button::before{content:'';position:absolute;inset:-6px}
.msx .tr2-cols{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px;padding:20px 8px 6px;user-select:none;-webkit-user-select:none}
.msx .tr2-c{position:relative;display:flex;flex-direction:column;align-items:center;min-width:0;border-radius:12px;padding:0 0 5px;background:#1d1740f2;border:2px solid #0f0d24;box-shadow:0 3px 0 #0f0d24;color:#fff;transition:transform .16s cubic-bezier(.3,1.6,.5,1)}
.msx .tr2-c .d{width:100%;height:48px;border-radius:9px 9px 0 0;display:grid;place-items:center;font-size:25px;line-height:1;background:color-mix(in srgb,var(--c) 52%,#0f0d24);box-shadow:inset 0 2px 0 #ffffff40}
.msx .tr2-c .nm{font-size:11px;font-weight:900;white-space:nowrap;line-height:1.3;margin-top:3px}
.msx .tr2-c .lv{display:flex;gap:2px;margin:2px 0 3px}
.msx .tr2-c .lv i{width:6px;height:6px;border-radius:2px;background:#0f0d24;box-shadow:0 0 0 1px #64748b}
.msx .tr2-c .lv i.on{background:#fde047;box-shadow:0 0 0 1px #7c2d12}
.msx .tr2-c .v{display:flex;align-items:center;justify-content:center;gap:2px;font-size:16px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}
.msx .tr2-c .g{font-style:normal;font-size:13px;font-weight:900;line-height:16px;height:16px;color:#475569}
.msx .tr2-c.gn .g{color:#fde047}
.msx .tr2-c.sel{transform:translateY(-12px);border-color:#fde047;background:#3a2f6b}
.msx .tr2-c.sel .d{background:var(--c)}
.msx .tr2-c.sel .g{font-size:20px;line-height:20px;height:20px}
.msx .tr2-c .fl{position:absolute;left:50%;top:-13px;transform:translateX(-50%);z-index:2;background:#fff;color:#1d1740;border-radius:5px;padding:1px 6px;font-size:11px;font-weight:900;white-space:nowrap}
.msx .tr2-c .fl.hi{background:#dc2626;color:#fff}
.msx .tr2-c .tm{position:absolute;right:-3px;top:-8px;z-index:1;font-style:normal;font-size:10px;font-weight:900;color:#422006;background:#fde047;border:1px solid #7c2d12;border-radius:4px;padding:0 3px;line-height:15px;transform:rotate(6deg)}
.msx .tr2-c.sel .tm{display:none}
.msx .tr2 .v-ft{background:none;border-top:0}
.msx .tr2 .in-run .im{animation:tr2in .42s cubic-bezier(.2,1.2,.4,1) both;animation-delay:calc(var(--i)*45ms)}
.msx .tr2 .tag.in-run .ray{animation:tr2ray .4s .2s ease-out both}
.msx .tr2 .tag.in-run .lb b{animation:tr2st .3s .32s cubic-bezier(.2,1.4,.4,1) both}
.msx .tr2 .tr2-hop{position:absolute;inset:0;transform-origin:50% 100%;animation:tr2hop .38s ease-out}
.msx .tr2-c.gn .g{animation:tr2up .3s ease-out}
@keyframes tr2in{0%{transform:translate(var(--fx),0);opacity:0}60%{transform:translate(0,-9%);opacity:1}100%{transform:none}}
@keyframes tr2ray{0%{transform:scale(.2);opacity:0}70%{transform:scale(1.15);opacity:1}}
@keyframes tr2st{0%{transform:rotate(-14deg) scale(2);opacity:0}100%{transform:rotate(-3deg);opacity:1}}
@keyframes tr2hop{0%{transform:none}25%{transform:scale(1.05,.93)}60%{transform:translateY(-5%) scale(.97,1.04)}100%{transform:none}}
@keyframes tr2up{0%{transform:translateY(60%);opacity:0}}
@media (prefers-reduced-motion:reduce){.msx .tr2 .in-run .im,.msx .tr2 .tag.in-run .ray,.msx .tr2 .tag.in-run .lb b,.msx .tr2 .tr2-hop,.msx .tr2-c.gn .g{animation:none}}
@media (max-height:700px){.msx:not(.land) .tr2-c .d{height:38px;font-size:21px}.msx:not(.land) .tr2-cols{padding-top:18px}.msx:not(.land) .tr2-inf{min-height:26px}.msx:not(.land) .tr2-left b{font-size:28px}}
@media (max-width:359px){.msx .tr2-cols{gap:3px;padding-left:6px;padding-right:6px}.msx .tr2-bar{grid-template-columns:48px 1fr 60px}.msx .tr2-cm .lb i{width:30px}.msx .tr2-c .v{font-size:13px}}
/* 戻る・見出しはホームの刷新(claude/home-refresh-20261222)と同じ考え: 枠なしの矢印+言葉・大きい生成り色の題 */
.msx .tr2-hd .v-hd .bk{background:none!important;border:0!important;box-shadow:none!important;padding:0 6px!important;font-size:13px;text-shadow:0 1px 0 #000}
.msx .tr2-hd .v-hd .ti{font-size:20px;color:#f4ecd6;text-shadow:0 2px 0 #0008}
/* 横: 左に舞台、右に数字とトレーニング。景色は全面のまま */
.msx .tr2>.tr2-side{display:contents}
.msx .tr2>.tr2-side>*{position:relative;flex:none}
.msx.land .tr2{display:block}
.msx.land .tr2-bg img{height:100%}
.msx.land .tr2-bg::after{background:linear-gradient(90deg,#0f0d2400 34%,#0f0d24d9 50%,#0f0d24f2 100%)}
.msx.land .tr2>.tr2-hd{position:absolute;left:0;top:0;width:46%;z-index:6}
.msx.land .tr2>.tr2-buff{position:absolute;left:0;top:46px;z-index:6}
.msx.land .tr2>.tr2-st{position:absolute;left:0;top:0;bottom:0;width:47%}
.msx.land .tr2>.tr2-side{display:block;position:absolute;right:0;width:53%}
.msx.land .tr2>.tr2-side.a{top:6px}.msx.land .tr2>.tr2-side.b{bottom:4px}
.msx.land .tr2 .tr2-pow{position:static;padding:0}
.msx.land .tr2-inf{min-height:28px}
.msx.land .tr2-cols{padding-top:16px}
.msx.land .tr2-c .d{height:34px;font-size:20px}
`;
function MsxTr2Ray() { // 友情タッグの子の足元。平らな丸でなく、地面に寝かせた星形の光
  const p = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2; const r = i % 2 ? 30 : (i % 4 ? 46 : 58); return `${(60 + Math.cos(a) * r).toFixed(1)},${(26 + Math.sin(a) * r * 0.42).toFixed(1)}`; }).join(' ');
  return <svg className="ray" viewBox="0 0 120 52" preserveAspectRatio="none" aria-hidden="true"><polygon points={p} fill="#f59e0b" stroke="#7c2d12" strokeWidth="1.5"/><polygon points={p} fill="#fef08a" transform="translate(18 7.8) scale(.7)"/></svg>;
}
function MsxTrainStage({ run, s, v, ev, card, stat, pv, SUC, lvOf, failOf, onPick, swipeOn, scrubOn, trail, arr, foot, onBack }) {
  const [stOpen, setStOpen] = useState(false);
  const [apt, setApt] = useState(false);
  const max = Math.max(1, s.hpMax); const hp = Math.max(0, Math.min(max, s.hp));
  const use = pv ? Math.round(pv.hp || 0) : 0; const stAdd = pv ? Math.round(pv.stress || 0) : 0;
  const after = Math.max(0, Math.min(max, hp - use)); const stAfter = Math.max(0, Math.min(100, s.stress + stAdd));
  const gain = (pv && pv.gain) || {};
  const aptL = typeof msxAptOf === 'function' ? msxAptOf(s.species) : null;
  const dsc = typeof SUC.dscOf === 'function' ? SUC.dscOf(s) : null;
  // 集まった仲間。友情タッグの子を手前へ。タッグの札は、このトレーニングで本当に起きるときだけ(親密度が足りるだけでは出さない)
  const tags = card && Array.isArray(card.tags) ? card.tags : [];
  const crew = (card ? card.members : []).map((i) => {
    const m = s.team[i]; const isD = !!(dsc && (dsc.i === i || (dsc.d2 && dsc.d2.i === i)));
    return { i, m, isD, tag: tags.includes(i), bond: s.bond[i], eff: Math.round(SUC.memberEffect(m, stat, SUC.loyalOf(s)) + (isD ? dsc.add : 0)) };
  });
  if (card && card.aid) crew.push({ i: 'aid', aid: true, tag: tags.includes('aid'), bond: s.aidBond });
  crew.sort((a, b) => Number(b.tag) - Number(a.tag));
  const left = v.period.key === 'final' ? Math.max(0, 3 - v.period.at) : v.period.left;
  const art = (c) => (c.aid ? <img src={typeof msxBody === 'function' ? msxBody(s.aid, 'happy') : msxFace(s.aid, 'happy')} alt="" draggable={false}/>
    : Array.isArray(c.m.colors) && c.m.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? <DyedMonsterImage baseId={c.m.species} src={msxMonImg(c.m.species)} masuColors={c.m.colors} alt="" draggable={false}/>
      : <img src={(!c.tag && typeof MONSTER_THUMBS === 'object' && MONSTER_THUMBS && MONSTER_THUMBS[c.m.species]) || msxMonImg(c.m.species)} alt="" draggable={false}/>); // 小さく立つ子は小さい絵(192px)で軽く。タッグの子は次の演出でも使う大きい絵
  return (
    <div className="tr2" data-msx-train-stage>
      <style>{MSX_TR2_CSS}</style>
      <div className="tr2-bg"><img src={msxSceneBg(s.turn).bg} alt=""/></div>
      <div className="tr2-hd"><MsxHd back="戻る" onBack={onBack} sub="トレーニング"/></div>
      <div className="tr2-side a">
        <div className="tr2-hud" data-msx-turn={s.turn}>
          <div className="tr2-left"><small>{v.period.name}</small><b>{left}</b>残りターン</div>
          <div className="tr2-bars">
            <div className="tr2-bar" style={{ '--b': after < max * 0.3 ? '#ef4444' : '#4ade80', '--u': '#b91c1c' }}><span>体力</span><div className="t"><i style={{ width: `${after / max * 100}%` }}/>{use > 0 ? <u style={{ left: `${after / max * 100}%`, width: `${Math.min(hp, use) / max * 100}%` }}/> : null}</div><span className="n">{hp}→<em style={{ '--e': after < max * 0.3 ? '#fca5a5' : '#fde047' }}>{after}</em></span></div>
            <div className="tr2-bar" style={{ '--b': '#c084fc', '--u': '#f0abfc' }}><span>ストレス</span><div className="t"><i style={{ width: `${s.stress}%` }}/>{stAdd > 0 ? <u style={{ left: `${s.stress}%`, width: `${stAfter - s.stress}%` }}/> : null}</div><span className="n">{s.stress}→<em>{stAfter}</em></span></div>
          </div>
          <button type="button" className="tr2-pow" onClick={() => setStOpen(true)} aria-label="6つの能力を見る" data-msx-band-pow><span>総合力<br/><b>{msxFmt(ev.power)}</b></span><i className={`${msxRankCls(ev.rank)} big`}>{ev.rank}</i></button>
        </div>
        {typeof MsxAidStrip === 'function' ? <MsxAidStrip s={s} v={v}/> : null}
      </div>
      <div className="tr2-buff">{typeof MsxBuffChips === 'function' ? <MsxBuffChips s={s}/> : null}</div>
      <div className="tr2-st" data-msx-train-swipe {...swipeOn} data-msx-train-mon={crew.length}>
        {crew.map((c, n) => {
          const p = MSX_TR2_SPOT[Math.min(n, MSX_TR2_SPOT.length - 1)];
          const at = { left: `${p.x}%`, bottom: `${p.b}%`, height: `${p.h}%`, zIndex: p.z, '--i': n, '--fx': p.x < 50 ? '-60%' : '60%' };
          const cls = `tr2-cm in-run${c.tag ? ' tag' : ''}${c.isD ? ' msx-dsc' : ''}`;
          const inner = <>{c.tag ? <MsxTr2Ray/> : <span className="sd"/>}<span className="im">{art(c)}</span>
            <span className="lb">{c.tag ? <b>{`タッグ${c.aid ? '' : ` +${c.m.tag}%`}`}</b> : !c.aid && c.eff > 0 ? <b>{`+${c.eff}%`}</b> : null}{c.tag ? null : <i aria-label={`親密度 ${c.bond}`}><u style={{ width: `${c.bond}%` }}/></i>}</span></>;
          return c.aid ? <div key={`${stat}-aid`} className={cls} style={at}>{inner}</div>
            : <span key={`${stat}-${c.i}`} style={{ display: 'contents' }}><MsxTr2Tap m={c.m} cls={cls} at={at} i={c.i}>{inner}</MsxTr2Tap></span>;
        })}
        <div className="tr2-me"><span className="sd"/><div className="tr2-hop" key={stat}><MsxMonArt run={run} className="mon" live/></div></div>
      </div>
      <div className="tr2-side b">
        <div className="tr2-inf"><span data-msx-train-mult>上がる量 <b>×{card ? card.mult : 1}</b></span>{aptL ? <button type="button" onClick={() => setApt(!apt)} aria-pressed={apt}>{apt ? '数字にもどす' : '素質を見る'}</button> : null}</div>
        <div className="tr2-cols" data-msx-train-swipe-row data-msx-train-scrub {...scrubOn}>
          {trail && trail.pts.length > 1 ? <svg className={`v-trail${trail.live ? '' : ' out'}`} width={trail.w} height={trail.h} viewBox={`0 0 ${trail.w} ${trail.h}`} aria-hidden="true"><polyline points={trail.pts.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ')} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg> : null}
          {MSX_STATS.map((k, n) => { const c = msxCardOf(v, k); const lv = lvOf(c) || 0; const u = gain[k] || 0; const fail = c ? Math.round(failOf(c, k === stat) * 100) : 0; return (
            <button type="button" key={k} className={`tr2-c${k === stat ? ' sel' : ''}${u > 0 ? ' gn' : ''}`} style={{ '--c': MSX_STAT_COLOR[k] }} onClick={() => onPick(k)} aria-pressed={k === stat} aria-label={`${MSX_STAT_NAME[k]} ${msxTrainName(k, lv || 1)} Lv.${lv} 失敗率${fail}%`}>
              {k === stat && c ? <span className={`fl${fail >= 20 ? ' hi' : ''}`} data-msx-train-fail>失敗{fail}%</span> : null}
              {c && c.tags.length ? <i className="tm" data-msx-train-tagmark>タッグ</i> : null}
              <span className="d">{MSX_STAT_ICON[k]}</span><b className="nm">{MSX_STAT_NAME[k]}</b>
              <span className="lv">{[1, 2, 3, 4, 5].map((x) => <i key={x} className={x <= lv ? 'on' : ''}/>)}</span>
              <span className="v">{apt && aptL ? <>素質 {aptL[n]}</> : <><i className={msxStatRankCls(s.stats[k])}>{msxStatRankOf(s.stats[k])}</i>{s.stats[k]}</>}</span>
              <em className="g" key={`${stat}${u}`}>{u > 0 ? `+${u}` : ''}</em>
            </button>); })}
        </div>
        {arr}
        {foot}
      </div>
      {stOpen ? <MsxStatSheet s={s} ev={ev} onClose={() => setStOpen(false)}/> : null}
    </div>
  );
}
// 仲間の絵そのものを押すと、いままでと同じアシスト詳細の窓(56-monhero-success-main.jsx の MsxCmTap と同じ中身)
function MsxTr2Tap({ m, cls, at, i, children }) {
  const [open, setOpen] = useState(false); const ref = React.useRef(null);
  const root = open && ref.current ? ref.current.closest('.msx') : null;
  return (<><button type="button" ref={ref} className={cls} style={at} data-msx-cm={i} onClick={() => setOpen(true)} aria-label={`${msxMemberName(m)}のアシスト効果を見る`}>{children}</button>
    {open && root && typeof MsxAssistDetail === 'function' && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal
      ? ReactDOM.createPortal(<MsxAssistDetail mem={m} kind={m.kind === 'base' ? 'base' : 'team'} name={msxMemberName(m)} sub={m.kind === 'base' ? 'ベースモン' : `Lv.${m.lv || 1}・${msxMonName(m.species)}`} onClose={() => setOpen(false)}/>, root) : null}</>);
}
