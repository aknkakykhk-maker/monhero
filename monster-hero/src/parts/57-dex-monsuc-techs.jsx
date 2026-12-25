// ===== モンスター図鑑の技の画面: モンヒロサクセスの技 =====
// 2026-12-24 社長「図鑑はモンバトモンサクビークエ全部の技見れるようにしたいね」(r1223-546〜548): まだ覚えていない技も、名前も動きも最初から全部見せる。
//   技の数・並び・間合い・段・覚え方は、サクセスと同じ技表(ASSISTANT_MASMON_TECHS)から自動で作る。技が増えてもここは直さない。
//   フロリエルだけは、サクセスの芯が専用の名前の技に替える(data/monhero-success.js の florielTechs)ので、芯の techsOf を読む。
//   舞台はサクセスの試合と同じ演出(MsxBoutStage)。技の振り付け(data/bout-moves/<なかま>.js)は、この切り替えを開いた時に、その子の分だけ読む。
//   表示のみ。保存・ランキングには触れない。
const dexMonsucRaw = (sp) => { const S = typeof ASSISTANT_MASMON_TECHS !== 'undefined' && ASSISTANT_MASMON_TECHS && ASSISTANT_MASMON_TECHS.species; const L = S && Object.prototype.hasOwnProperty.call(S, sp) ? S[sp] : null; return Array.isArray(L) ? L : []; };
const dexMonsucHas = (sp) => typeof msxReleased === 'function' && msxReleased() && dexMonsucRaw(sp).length > 0;
const dexMonsucDistOf = (t) => (Array.isArray(t && t.dist) && Number.isInteger(t.dist[0]) ? Math.max(0, Math.min(3, t.dist[0])) : 0);
// 覚え方: 初めから / 能力の下限と、もとになる技の熟練
const dexMonsucLearn = (t, all) => {
  const L = (t && t.learn) || {}; if (L.start) return ['初めから覚えている'];
  const out = Object.entries(L.st || {}).map(([k, n]) => `${MSX_STAT_NAME[k] || k}${n}`);
  Object.entries(L.need || {}).forEach(([id, n]) => { const b = all.find((x) => x.id === id); if (b) out.push(`${b.name}の熟練${n}`); });
  return out.length ? out : ['—'];
};
const dexMonsucFoe = (sp) => (sp === 'Golem' ? 'Mocchi' : 'Golem');

const DEX_MONSUC_CSS = `
[data-dex-skill-stage] .dxm-seg{flex:none;min-width:0}[data-dex-skill-stage] .dxm-seg .mhg-seg{display:flex;width:100%}
[data-dex-skill-stage] .dxm-seg .mhg-seg>button{padding:0 4px}
[data-dex-skill-stage] .dxm-stage .mbx-num,[data-dex-skill-stage] .dxm-stage .mbx-band{display:none}
[data-dex-skill-stage] .dxm-view{position:absolute;left:0;right:0}
[data-dex-skill-stage] .dxm-still{position:absolute;left:50%;bottom:8%;width:min(62%,260px);aspect-ratio:1;transform:translateX(-50%)}
[data-dex-skill-stage] .dxm-still>*{width:100%;height:100%}
.dxm-line{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:2px 2px 4px}
.dxm-line button{min-height:44px;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;border:2px solid transparent;border-radius:10px;color:#fff6dc;font-weight:900;background:linear-gradient(#17251f,#1f302a) padding-box,linear-gradient(#0a0d0c,#5d6d65) border-box;-webkit-tap-highlight-color:transparent}
.dxm-line b{font-size:20px;line-height:1;color:var(--dc);text-shadow:0 1px 1px #000,0 0 4px #000}.dxm-line small{font-size:11px;font-weight:700;color:#e8efe9}
.dxm-line button[aria-pressed=true]{background:${rfStone('#4a6b5e', 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}.dxm-line button:active{transform:translateY(2px)}
.dxm-card{flex:none;min-width:0;padding:0 2px}
.dxm-pic{position:relative;width:64px;height:64px;border-radius:12px;overflow:hidden;border:2px solid var(--kc);background:#0f1f1a}.dxm-pic{--tgg:26%}.dxm-pic .tg-img{width:100%;height:100%;display:block;object-fit:cover}
.dxm-name{font-size:20px;line-height:1.15;font-weight:900;color:#fff6dc;word-break:keep-all;overflow-wrap:anywhere}.dxm-name.long{font-size:16px}
.dxm-meta{margin-top:4px;font-size:11px;line-height:1.35;font-weight:700;color:#d9e4dc}.dxm-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-height:23px}.dxm-head>b{flex:none;font-size:13px;font-weight:900;color:var(--kc)}
.dxm-gr{display:grid;grid-template-columns:4.4fr 3.4fr 6fr 6fr 5.2fr;margin-top:8px;padding:6px 0;border-block:1px solid #a98a4e88}
.dxm-gr>span{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;font-size:10px;font-weight:700;line-height:1;color:#c9d6cd;white-space:nowrap}.dxm-gr>span+span{border-left:1px solid #a98a4e55}
.dxm-gr b{font-size:20px;line-height:1;font-weight:900;color:#fff6dc}.dxm-gr b.gSS,.dxm-gr b.gS{color:#fde047}.dxm-gr b.gA{color:#fb923c}.dxm-gr b.gB{color:#86efac}.dxm-gr b.gx,.dxm-gr b.gF,.dxm-gr b.gG{color:#9fb0a6}.dxm-gr sup{font-size:12px;line-height:0;vertical-align:.45em}
.dxm-learn{margin-top:6px;font-size:13px;line-height:1.35;font-weight:700;color:#fff6dc;min-height:1.35em}.dxm-learn i{font-style:normal;font-size:11px;color:#ffe9a0;margin-right:8px}.dxm-learn span{white-space:nowrap}
.dxm-tiles{flex:none;display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;overscroll-behavior:contain;padding:4px 2px 2px;min-width:0}
.dxm-tiles button{flex:0 0 80px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:0;border:0;background:none;color:#fff6dc;-webkit-tap-highlight-color:transparent}
.dxm-tiles .dxm-pic{box-shadow:0 3px 0 #0a0d0c}.dxm-tiles button:active .dxm-pic{transform:translateY(2px);box-shadow:0 1px 0 #0a0d0c}
.dxm-tiles button[aria-pressed=true] .dxm-pic{outline:3px solid #fde047;outline-offset:1px}.dxm-tiles button[aria-pressed=true]{color:#fde047}
.dxm-tiles small>span{display:block;letter-spacing:-.04em}.dxm-tiles small{width:100%;height:28px;line-height:14px;font-weight:700;text-align:center;word-break:keep-all;overflow-wrap:anywhere}
@media(max-width:359px){.dxm-meta{letter-spacing:-.05em}.dxm-learn{letter-spacing:-.08em}.dxm-line b{font-size:16px}.dxm-name{font-size:16px}.dxm-gr{margin-top:4px;padding:6px 0 4px}.dxm-gr b{font-size:16px}.dxm-learn{margin-top:4px;font-size:11px}.dxm-tiles .dxm-pic{width:52px;height:52px}}
@media(orientation:landscape) and (min-width:540px){
  [data-dex-skill-stage][data-dex-skill-seg]{grid-template-rows:auto auto minmax(0,1fr)}
  [data-dex-skill-stage][data-dex-skill-seg] .dxm-seg{grid-column:2;grid-row:2}
  [data-dex-skill-stage][data-dex-skill-seg] [data-attack-preview-stage]{grid-row:1/4}
  [data-dex-skill-stage][data-dex-skill-seg] .dex-skill-shelf{grid-row:3}
  [data-dex-skill-stage][data-dex-skill-seg=success]{grid-template-columns:minmax(0,1fr) minmax(280px,40%);grid-template-rows:auto auto minmax(0,1fr) auto}
  [data-dex-skill-stage][data-dex-skill-seg=success] [data-attack-preview-stage]{grid-row:1/4}
  [data-dex-skill-stage][data-dex-skill-seg=success]>.mh-screen-head.mh-screen-head{flex-wrap:nowrap}[data-dex-skill-stage][data-dex-skill-seg=success]>.mh-screen-head.mh-screen-head>div{flex-basis:auto}
  [data-dex-skill-stage] .dxm-line{grid-column:1;grid-row:4}
  .dxm-learn{font-size:11px}
  [data-dex-skill-stage] .dxm-side{grid-column:2;grid-row:3/5;min-height:0;overflow-y:auto;overscroll-behavior:contain}
}
[data-dex-monsuc-door][data-dex-monsuc-door]{display:block;width:100%;border:2px solid transparent;border-radius:12px;background:${rfStone('#3f5d52', 30, 0, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #1d2a25}
.dxm-door{display:flex;align-items:center;gap:6px;width:100%;min-height:60px;padding:6px 8px;color:#fff6dc;text-align:left}
.dxm-door>span:first-child{flex:1;min-width:0;font-size:13px;font-weight:900;line-height:1.35}.dxm-door small{display:block;font-size:11px;font-weight:700;color:#ffe9a0}
.dxm-door .dxm-pic{--tgg:29%;flex:none;width:44px;height:44px;border-radius:8px}
.dxm-side{flex:none;display:flex;flex-direction:column;gap:6px;min-width:0}
`;
const DEX_MONSUC_DIST = [['零', '#ff8a7a'], ['近', '#ffd75a'], ['中', '#8fe39a'], ['遠', '#8cc8ff']];
const dexMonsucKind = (t) => (t.kind === 'wise' ? ['かしこさ技', '#6fd08a'] : ['ちから技', '#f5c04a']);

// 詳細の「技」タブから、サクセスの技の画面へ入る札。次に開く技の画面で、どの遊びから見せるかだけを渡す(保存しない)
let dexSkillGameNext = 'battle';
const dexTakeSkillGame = () => { const g = dexSkillGameNext; dexSkillGameNext = 'battle'; return g; };
function DexMonsucDoor({ mon, onOpen }) {
  if (!dexMonsucHas(mon.id)) return null;
  const L = dexMonsucRaw(mon.id), n = mon.id === 'Floriel' ? 0 : L.length, big = L.slice().sort((a, b) => (Number(b.rank) || 1) - (Number(a.rank) || 1)).slice(0, 3);
  return <TapCard data-dex-monsuc-door onClick={() => { dexSkillGameNext = 'success'; onOpen(); }}><style>{DEX_MONSUC_CSS}</style>
    <span className="dxm-door"><span>モンヒロサクセスの技<small>{n ? `${n}技・` : ''}動きも見られる</small></span>{big.map((t) => <span key={t.id} className="dxm-pic" style={{ '--kc': dexMonsucKind(t)[1] }}><MsxSkillArt t={t} uid="dexd"/></span>)}</span></TapCard>;
}

function DexMonsucTechs({ mon, colors }) {
  const sp = mon.id;
  const [techs, setTechs] = useState(() => (sp === 'Floriel' ? [] : dexMonsucRaw(sp)));
  useEffect(() => {
    if (sp !== 'Floriel') return undefined; let on = true;
    msxLoad().then((x) => { if (on) setTechs((x && x.SUC && x.SUC.techsOf(sp)) || dexMonsucRaw(sp)); }).catch(() => { if (on) setTechs(dexMonsucRaw(sp)); });
    return () => { on = false; };
  }, [sp]);
  return techs.length ? <DexMonsucTechsBody key={sp} mon={mon} colors={colors} techs={techs}/> : <div data-attack-preview-stage className="dxm-stage" aria-busy="true"/>;
}

function DexMonsucTechsBody({ mon, colors, techs }) {
  const sp = mon.id, rows = useMemo(() => [0, 1, 2, 3].map((d) => techs.filter((t) => dexMonsucDistOf(t) === d).sort((a, b) => (Number(a.rank) || 1) - (Number(b.rank) || 1))), [techs]);
  const [pick, setPick] = useState(() => (rows.find((r) => r.length) || [])[0]);
  const dist = dexMonsucDistOf(pick);
  // 舞台へ渡す記録。技を選ぶたびに、(間合いが変わる時は)歩く行 → 技の行 → 立つ行 を足していく
  const base = (d) => ({ r: 1, d, ga: 50, gb: 50 });
  const [run, setRun] = useState(() => ({ pos: 0, log: [{ ...base(dist), ev: 'stand', aHp: [1000], bHp: [1000], aMoves: [techs], bMoves: [[]] }] }));
  const [live, setLive] = useState(null);
  const box = useRef(null), timer = useRef(0), tilesRef = useRef(null); const [size, setSize] = useState([0, 0]);
  React.useLayoutEffect(() => {
    const el = box.current; if (!el) return undefined; const fit = () => setSize((o) => (o[0] === el.clientWidth && o[1] === el.clientHeight ? o : [el.clientWidth, el.clientHeight])); fit();
    if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }
    const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  const frames = useMemo(() => ambwFramesOf(run.log), [run.log]);
  const teams = useMemo(() => ({ A: { members: [{ species: sp, name: mon.name, colors: Array.isArray(colors) ? colors.slice() : [] }] }, B: { members: [{ species: dexMonsucFoe(sp), name: '' }] } }), [sp, (Array.isArray(colors) ? colors : []).join(',')]);
  const infoOf = (log, e) => {
    if (e.ev !== 'tech') return { e, fx: {}, hitMs: 0, total: e.ev === 'move' ? 820 : 900, tier: 1 };
    const mk = monsucMotionKind(sp, msaTechInfo(log, e)), fx = msaFxOf(log, e, false, 1);
    return { e: { ...e, motionKind: mk }, fx, hitMs: fx.pre + msaMotionMs(mk).hit, total: Math.round(msaStepMs(e, teams.A, false, log, 1, monsucMotionKind)), tier: msaDmgTier(e.dmg, 1000, e, fx) || 1 };
  };
  const crop = size[1] > 0 && size[1] < 300 ? Math.round((300 - size[1]) * 0.75) : 0; // 低い舞台は、上の空きを枠の外へ出して2体を大きく見せる
  const now = infoOf(run.log, run.log[run.pos] || run.log[0]);
  // 1行の長さが過ぎたら次の行へ。最後の行(立つ)で止まる
  useEffect(() => {
    if (run.pos >= run.log.length - 1) return undefined;
    timer.current = setTimeout(() => setRun((r) => (r.pos < r.log.length - 1 ? { ...r, pos: r.pos + 1 } : r)), now.total);
    return () => clearTimeout(timer.current);
  }, [run]);
  const play = (t) => {
    const d = dexMonsucDistOf(t);
    setPick(t); if (live !== true) return;
    setRun((r) => {
      const log = r.log.slice(0, r.pos + 1), last = frames[r.pos] ? frames[r.pos].d : d;
      if (last !== d) log.push({ ...base(d), ev: 'move', side: 'A', to: d });
      log.push({ ...base(d), ev: 'tech', side: 'A', i: 0, ti: 0, move: t.id, name: t.name, kind: t.kind, p: 70, hit: true, guarded: false, crit: false, dmg: 60 + (Number(t.rank) || 1) * 45, foeHp: 800 }, { ...base(d), ev: 'rest' });
      return { log, pos: r.pos + 1 };
    });
  };
  // 選んだ技の絵が、端で切れずに全部見える所まで横へ送る(縦320・横画面で、右端の技が切れたままだった)
  React.useLayoutEffect(() => {
    const el = tilesRef.current, on = el && el.querySelector('[aria-pressed="true"]'); if (!on) return;
    const a = el.getBoundingClientRect(), b = on.getBoundingClientRect(), pad = 8;
    const by = b.left < a.left + pad ? b.left - a.left - pad : b.right > a.right - pad ? b.right - a.right + pad : 0;
    if (by) el.scrollLeft += by;
  }, [pick.id, size]);
  const goDist = (d) => { if (d === dist || !rows[d].length) return; Audio_.se.tap(); play(rows[d][0]); if (tilesRef.current) tilesRef.current.scrollLeft = 0; };
  const opt = msxFxStageOpt(), stageOn = !!opt && msxBoutOn() && live !== false;
  const [kindName, kc] = dexMonsucKind(pick), moved = msxTechMoveTxt(pick).replace(/\u200b/g, '');
  const g = (k) => { const v = msaTechGrade(k, pick[k]); return <b className={`g${v === '−' ? 'x' : v}`}><MsaGradeTxt k={k} v={pick[k]}/></b>; };
  return <>
    <div ref={box} data-attack-preview-stage className="dxm-stage" data-dex-monsuc-stage={live === true ? 'live' : stageOn ? 'wait' : 'still'}>
      {stageOn && <div className="dxm-view" style={{ top: -Math.round(crop * 0.72), height: size[1] + crop }}><MsxBoutStage venue="stadium" log={run.log} frames={frames} pos={run.pos} teams={teams} e={now.e} fx={now.fx} hitMs={now.hitMs} total={now.total} tier={now.tier} w={size[0]} h={size[1] + crop} light={opt.light} shake={opt.shake} sound crowd={false} view onLive={setLive}/></div>}
      {live !== true && <div className="dxm-still">{mon.imgUrl ? dexMonsterArtImage(mon, mon.name, false, colors, null, false) : <DexMonsterArt mon={mon} alt={mon.name}/>}</div>}
    </div>
    <div className="dxm-line" role="group" aria-label="間合い">
      {DEX_MONSUC_DIST.map(([n, c], d) => <button type="button" key={n} data-dex-monsuc-dist={d} aria-pressed={d === dist} disabled={!rows[d].length} style={{ '--dc': c }} onClick={() => goDist(d)}><b>{n}</b><small>{rows[d].length}技</small></button>)}
    </div>
    <div className="dxm-side">
      <div ref={tilesRef} className="dxm-tiles mh-scroll" role="group" aria-label={`${MSA_DC_DIST[dist]}の技`}>
        {rows[dist].map((t) => <button type="button" key={t.id} data-dex-monsuc-tech={t.id} aria-pressed={t.id === pick.id} style={{ '--kc': dexMonsucKind(t)[1], ...(msaTechNameParts(t.name).some((x) => [...x].length > 8) ? { flexBasis: 94 } : null) }} onClick={() => { Audio_.se.tap(); play(t); }}>
          <span className="dxm-pic"><MsxSkillArt t={t} uid="dexl"/></span><small>{msxTechNmNode(t.name)}</small></button>)}
      </div>
      <div className="dxm-card" data-dex-monsuc-card={pick.id} style={{ '--kc': kc }}>
        <div className="dxm-head"><span className={`dxm-name${[...pick.name].length > 11 ? ' long' : ''}`}>{pick.name}</span><b>{kindName}</b></div>
        <div className="dxm-meta">{[MSA_TECH_HABIT[pick.habit] ? MSA_TECH_HABIT[pick.habit][1] : '', moved].filter(Boolean).join('・') || '—'}</div>
        <div className="dxm-gr">
          <span>{g('power')}ダメージ</span><span>{g('hit')}命中</span><span>{g('gd')}ガッツダウン</span><span>{g('crit')}クリティカル</span><span><b>{pick.guts}</b>消費ガッツ</span>
        </div>
        <div className="dxm-learn"><i>覚え方</i>{dexMonsucLearn(pick, techs).map((x, i) => <React.Fragment key={x}>{i ? '・' : ''}<wbr/><span>{x}</span></React.Fragment>)}</div>
      </div>
    </div>
  </>;
}
