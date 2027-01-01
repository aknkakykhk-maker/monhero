// ==================== モンサク: 作り込んだ季節の行事の、共通の台 ====================
// 2026-12-31 社長がクリスマス(56-monsuc-season-xmas.jsx)を「これを基準にする」と決めた形を、ほかの行事でも使うための部品。
//   MsxSeasonShow … 進み(入り → 選ぶ物が来る → 選ぶ → 近づく → 手で遊ぶ → ためる → 見せ場 → 能力が伸びる → 記念の品)・保存・台詞・結果の板を持つ
//   行事ごとの部品は、場所・小物・題字・手で遊ぶ所・見せ場だけを MSX_SEASON_DEFS[種類] に書く(種類は芯の表 SHOW の show)
//   見た目の部品(板・吹き出し・題字の動きなど)は、クリスマスの画面の CSS(.msx-xm)をそのまま使い、色と動きだけを行事ごとに足す
// 行事の部品に書く物:
//   title 行事の名前 / bgm 場面の音の名前(success-sounds.js)/ se(名前) 効果音のファイル / ses 先に読む効果音 / art 先に開く絵 / src(名前) 絵(題字 title・字 w-*・おもちゃ toy-*)
//   layout(W,H) 置き場所 / cls 足すクラス / css / Stage 場所の絵 / Main 選ぶ物と、手で遊ぶ所 / amb 漂う物 / onOpen(P) 見せ場の粒 / openMs / shakeMs
//   遊びの途中は1区切りごとに控え、閉じて開き直したら「もう一度始める」の後に続きから(useMsxSeaPlay)。行事の部品は keep(残す物) で書き、saved で読む。over(saved) … もう残りが無いか
//   Main に渡す P: { L, phase, c, hits, hold, big, grade, opened, playing, calm, lite, fx(粒)・mon(モンスターの置き場所)の ref, stats(k), label(k), choose(k), judge(点), nod(点), ext, setExt, finish(できばえ), src, se, saved(開き直した時の控え)・keep(残す物)・paused(「もう一度始める」を待つ間 true の ref) }
const MSX_SEASON_DEFS = {};
const msxSeasonShowOf = (view) => { const k = msxShowKind(view); return k === 'xmas' ? MsxXmasShow : Object.prototype.hasOwnProperty.call(MSX_SEASON_DEFS, k) ? MsxSeasonShow : null; };
// 保存にある行事の画面(out.ev)を、芯が今その育成で出す行事に合わせる。芯が新しいほうを出さない育成(芯の showOf が無い)では、前の行事の画面と選択肢にする。結果が出たあとはそのまま
const msxSeasonRunFix = (run, E) => {
  const o = run && run.out; const v = o && o.ev; if (!v || !v.show || o.picked || !E || E.showOf(run.s, v.id)) return run;
  const p = run.s.ev && run.s.ev.pend; const r = p && p.id === v.id ? E.open(run.s, p.slot) : null; const old = r && r.out && r.out.ev; const { show: _show, ...rest } = v; void _show;
  const ch = (E.BY_ID[v.id] && E.BY_ID[v.id].ch) || {}; return { ...run, out: { ...o, ev: old && !old.show ? old : { ...rest, lines: v.id, choices: (v.choices || []).filter((x) => ch[x.c]) } } };
};
const msxSeaPlayFile = (f) => { if (typeof SuccessSound !== 'undefined' && SuccessSound.seFile) SuccessSound.seFile(f, { now: true }); };
// 記念の品の効き目の言い方(芯の表 MEMENTO。1つの品に1種類)
const msxMemoFx = (M) => (!M ? '' : M.tech ? `修行で技を覚える確率 +${Math.round(M.tech * 100)}%` : `大成功の確率 +${Math.round((M.great || 0) * 100)}%`);
// 遊びの途中の控え。置き場所は途中の育成の記録の中だけ(mh_monsuc_run_v1 の out.sea)。結果が決まると消える
//   { v:1, id:行事, c:選んだ物, hits:[1回ごとの判定] } / 2年目の10月 { k:向き, g:[[隠れる場所, 見つけたか]], left:残りms } / 3年目の10月 { t:進んだms, n:点, x:[落ちる所], e:'0未・1受けた・2落ちた' }
const msxSeaPlayOf = (run, view) => { const o = run && run.out; const q = o && !o.picked ? o.sea : null; if (!q || typeof q !== 'object' || q.v !== 1 || !view || q.id !== view.id || !['a', 'b', 'c'].includes(q.c)) return null; return { ...q, hits: Array.isArray(q.hits) ? q.hits.filter((x) => x === 0 || x === 1 || x === 2).slice(0, 3) : [] }; };
const useMsxSeaPlay = (run, setRun, view, over) => {
  const at = useRef(run); at.current = run; const [saved] = useState(() => msxSeaPlayOf(run, view)); const [wait, setWait] = useState(() => !!saved && !over(saved)); const paused = useRef(wait); paused.current = wait;
  const keep = (x) => { const r = at.current; if (!r.out || r.out.picked) return; const next = { ...r, out: { ...r.out, sea: { v: 1, id: view.id, ...x } } }; at.current = next; setRun(next, true); }; // 書けなくても遊びは止めない(true = 「保存できませんでした」の窓を出さない)
  return { at, saved, wait, paused, keep, go: () => setWait(false) };
};
// 開き直した時の合図。押すまで、灯り・残り時間・落ちてくる物は止まったまま
function MsxSeaAgain({ onGo }) { return <div className="sea-again" onClick={(e) => e.stopPropagation()}><div className="v-ft"><button type="button" className="go" onClick={onGo} data-msx-season-again>もう一度始める ▶</button></div></div>; }
// 結果を芯へ渡して保存する(MsxEvent の choose と同じ形)。手で遊ぶ所が終わった瞬間に呼ぶので、開けるところを見ずに閉じても結果は同じ
const msxSeaCommit = ({ run, setRun, view, c, grade, playPre, title, label }) => {
  const { SUC } = msxSuc; const s = run.s; const { sea: _sea, ...o } = run.out || {}; void _sea; // 遊びの途中の控えは、結果が決まったら要らない
  if (typeof msxSeenMark === 'function') msxSeenMark(view.id, c);
  const r = SUC.events.pick(s, c, { grade }); if (!r.out || !r.out.ok) return; const pp = playPre;
  const log = typeof msxFlowOn === 'function' && msxFlowOn() ? { log: [...(run.log || []), { turn: s.turn, t: msxFlowEvText(title, label, s, r.state) }].slice(-20) } : {};
  if (r.out.delta && r.out.delta.mem && typeof msxMemoKeep === 'function') msxMemoKeep(s.id, [r.out.delta.mem]); // 品は育成の後も残す(56-monsuc-memento.jsx)
  setRun({ ...run, ...log, s: r.state, out: { ...o, picked: { c, grade, scenes: [], before: s.stats, hp0: pp ? pp.hp0 : s.hp, st0: pp ? pp.st0 : s.stress, ...gfxSnap(s), ...(pp && Number.isFinite(pp.ama0) ? { ama0: pp.ama0, ...(Number.isFinite(pp.loy0) ? { loy0: pp.loy0 } : {}) } : {}), delta: r.out.delta || null } } });
};
// 結果の板: 伸びた能力2つ → 体力 → ストレス(どれも同じ大きさの行で、1つずつ。2027-01-01 社長「回復のシーンがなかった」)・忠誠度など・記念の品・次へ
//   row … いくつ目の行まで動いたか(1〜4 = 能力・能力・体力・ストレス / 5 = 小さい札も)
const MSX_SEA_CARE = Object.freeze({ hp: 'images/success/season/care-hp.webp', stress: 'images/success/season/care-stress.webp', se: 'audio/se-sea-heal.mp3' });
const MSX_SEA_ROWS = 5;
function MsxSeaRow({ on, cls = '', art, name, from, to, max, calm, plus, word = false }) {
  return <div className={`xm-row${cls}${on ? ' on' : ''}`} data-msx-season-row={cls.trim() || 'stat'} data-to={to}><img src={art} alt="" draggable={false}/><span className="nm">{name}</span><MsxXmNum from={from} to={to} on={on} calm={calm}/><em className={word ? 'w' : ''}>{plus}</em><i className="tr"><u style={{ transform: `scaleX(${Math.max(0, Math.min(1, (on ? to : from) / Math.max(1, max)))})` }}/></i></div>;
}
function MsxSeaPanel({ L, s, picked, stats, row, calm, keep, toy, mem, onNext }) {
  const E = msxSuc.SUC.events; const M = (mem && E.MEMENTO && E.MEMENTO[mem]) || null; const look = mem && MSX_MEMO_LOOK[mem]; const gained = picked && picked.delta ? picked.delta.stats || {} : {};
  const chips = picked && typeof msxGfxItemsOf === 'function' ? msxGfxItemsOf(picked, s).filter((x) => !['hp', 'stress'].includes(x.k) && Math.round(x.from) !== Math.round(x.to)) : [];
  const n = (x, d) => (Number.isFinite(x) ? Math.round(x) : d); const hp1 = n(s.hp, 0); const hp0 = picked ? n(picked.hp0, hp1) : hp1; const st1 = n(s.stress, 0); const st0 = picked ? n(picked.st0, st1) : st1; const max = Math.max(1, n(s.hpMax, 100)); const sign = (d) => (d > 0 ? `+${d}` : `−${Math.abs(d)}`);
  return <div className="xm-panel" style={{ left: L.panel.left, right: L.panel.right, bottom: L.panel.bottom }}>
    <div className="xm-rows">{stats.map((x, i) => <MsxSeaRow key={x} on={row > i} art={toy(x)} name={MSX_STAT_NAME[x]} from={picked ? picked.before[x] : s.stats[x]} to={s.stats[x]} max={(s.cap && s.cap[x]) || 999} calm={calm} plus={`+${gained[x] || 0}`}/>)}
      <MsxSeaRow cls=" hp" on={row > 2} art={MSX_SEA_CARE.hp} name="体力" from={hp0} to={hp1} max={max} calm={calm} plus={hp1 !== hp0 ? sign(hp1 - hp0) : '満タン'} word={hp1 === hp0}/>
      <MsxSeaRow cls=" st" on={row > 3} art={MSX_SEA_CARE.stress} name="ストレス" from={st0} to={st1} max={100} calm={calm} plus={st1 !== st0 ? sign(st1 - st0) : 'なし'} word={st1 === st0}/></div>
    <div className={`xm-chips${row > 4 ? ' on' : ''}`}>{chips.map((x) => { const d = Math.round(x.to) - Math.round(x.from); return <span key={x.k}><span className="e" data-ki={msxKiOf(x.e)}>{msxKiOf(x.e) ? null : x.e}</span>{x.name}<b className={(x.good === undefined ? d > 0 : x.good) ? 'u' : 'd'}>{sign(d)}</b></span>; })}</div>
    {M && look ? <div className={`xm-mem${keep ? ' on' : ''}`} data-msx-season-mem={mem}><img src={look.art} alt="" draggable={false}/><span><small>記念の品</small><b>{M.name}</b><u>{msxMemoFx(M)}・{M.tech ? '育成中だけ' : '育成が終わるまで'}</u></span></div> : null}
    <div className="v-ft"><button type="button" className="go" onClick={(e) => { e.stopPropagation(); onNext(); }} data-msx-season-next>次へ ▶</button></div>
  </div>;
}
// 結果の行を1つずつ動かす。体力の行では、モンスターが光に包まれてはねる(CSS の .heal)。どの行事も同じ進み
const msxSeaGrow = ({ after, calm, root, fx, L, setRow, se, gold, done }) => {
  const at = calm ? [100, 200, 300, 400, 500, 1000] : [450, 1150, 1850, 2750, 3450, 4150];
  [0, 1, 2, 3].forEach((i) => after(at[i], () => { setRow(i + 1); if (i === 2) msxSeaPlayFile(MSX_SEA_CARE.se); else se(i === 3 ? 'stat1' : `stat${i + 1}`);
    const el = root.current && root.current.querySelectorAll('.xm-row')[i]; if (!el || !fx.current) return; const r = el.getBoundingClientRect(); const q = root.current.getBoundingClientRect(); fx.current.rise(r.left - q.left + r.width / 2, r.top - q.top + r.height * 0.7, r.width * 0.42, i === 2 ? 26 : 18, i === 2 ? '#7dffa0' : i === 3 ? '#ff9ed0' : gold);
    if (i === 2) { const m = root.current.querySelector('.xm-mon'); const b = m && m.getBoundingClientRect(); if (b) { fx.current.rise(b.left - q.left + b.width / 2, b.top - q.top + b.height * 0.8, b.width * 0.42, 34, '#8affb0'); fx.current.spark(b.left - q.left + b.width / 2, b.top - q.top + b.height * 0.45, 22, '#eaffd0', 260); } } }));
  after(at[4], () => setRow(MSX_SEA_ROWS)); after(at[5], done);
};
// 選ぶ物の下の、伸びる能力の札(3つ)
function MsxSeaTags({ L, stats }) {
  return ['a', 'b', 'c'].map((k, i) => <div key={k} className="xm-tag" style={{ left: `${L.box[i].x}px`, top: `${L.tag.y + (L.land ? 0 : L.box[i].y - L.box[0].y)}px`, width: `${L.tag.w}px`, animationDelay: `${700 + i * 90}ms` }} aria-hidden="true">{stats(k).map((x) => <span key={x} data-ki={x}>{msxIk(x, MSX_STAT_ICON[x], 'stat')}{MSX_STAT_NAME[x]}</span>)}</div>);
}
// 題字の縦横の割合(ratio = 高さ / 幅)を渡すと、題字の間だけ人物を下げる量も合わせ直す
const msxSeaLayout = (W, H, ratio) => { const L = msxXmLayout(W, H); if (L.land) return { ...L, title: { ...L.title, w: Math.min(L.title.w, (H * 0.8) / ratio) } }; const th = L.title.w * ratio; const y = th / 2 + 12; return { ...L, title: { ...L.title, y }, dn: Math.max(0, Math.round(y + th / 2 + 10 - H * 0.18)) }; };
// 場所の絵(割合の座標)→ 画面の px。.sea-bg の置き方(CSS)と同じ計算。iw・ih は絵の大きさ
const msxSeaBgMap = (L, iw, ih) => { const bh = L.H * (L.land ? 1 : 1.04); const k = Math.max(L.W / iw, bh / ih); const ox = (L.W - iw * k) / 2; const oy = (bh - ih * k) * (L.land ? 0.6 : 0.62); return { at: (x, y) => [ox + x * iw * k, oy + y * ih * k], h: ih * k, w: iw * k }; };
const MSX_SEA_STATE = Object.freeze({ drop: 'pick', shake: 'open', open: 'grow', grow: 'keep', in: 'drop' });

function MsxSeasonShow({ run, setRun, view, ctx, bondLv, playPre, onDone }) {
  const { SUC } = msxSuc; const D = MSX_SEASON_DEFS[msxShowKind(view)]; const s = run.s; const o = run.out || {}; const picked = o.picked || null; const sc = msxSuc.script;
  const opt = typeof msxTfxOpt === 'function' ? msxTfxOpt() : { lite: false, calm: false }; const calm = opt.calm; const lite = opt.lite;
  const rounds = D.rounds || 3; const play = useMsxSeaPlay(run, setRun, view, (q) => (D.over ? D.over(q) : q.hits.length >= rounds)); const saved = picked ? null : play.saved;
  const [phase, setPhase] = useState(picked ? 'keep' : saved ? 'play' : 'in');
  const [c, setC] = useState(picked ? picked.c || 'a' : saved ? saved.c : null);
  const [hits, setHits] = useState(saved ? saved.hits : []);
  const [hold, setHold] = useState(null); // 直前の判定(0・1・2)
  const [row, setRow] = useState(picked ? 9 : 0);
  const root = useRef(null); const fx = useRef(null); const mon = useRef(null); const timers = useRef([]); const ended = useRef(false); const live = useRef({});
  const [size, setSize] = useState(null);
  const [ext, setExt] = useState(null); // 行事ごとの遊びの途中の持ち物(見つけた数など)
  const after = (ms, f) => { const t = setTimeout(f, ms); timers.current.push(t); return t; };
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  React.useLayoutEffect(() => { const el = root.current; if (!el) return undefined; const fit = () => setSize({ W: el.clientWidth, H: el.clientHeight }); fit(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(fit) : null; if (ro) ro.observe(el); return () => { if (ro) ro.disconnect(); }; }, []);
  const L = size ? D.layout(size.W, size.H) : null;
  // 絵と音を先に開いておく(場面が替わる瞬間に止まらないように)。向きが変わったら、その向きの絵だけを足す
  useEffect(() => { if (!L) return; [...D.art(L.land), MSX_SEA_CARE.hp, MSX_SEA_CARE.stress, ...['happy', 'excited', 'surprise', 'wink'].map((e) => msxXmBody(s.aid, e))].forEach((u) => { const i = new Image(); i.src = u; if (i.decode) i.decode().catch(() => {}); }); }, [!!L, L && L.land]);
  useEffect(() => { if (typeof SuccessSound !== 'undefined' && SuccessSound.preloadFiles) SuccessSound.preloadFiles([...D.ses.map(D.se), MSX_SEA_CARE.se]); return clear; }, []);
  useEffect(() => { if (view && view.id && typeof msxSeenMark === 'function') msxSeenMark(view.id); }, [view && view.id]);
  msxUseScene(D.bgm, { season: D.season || '' });
  const se = (n) => msxSeaPlayFile(D.se(n));
  const c2 = { ...ctx, bond: bondLv }; const evOf = (x) => { try { return (sc && typeof sc.event === 'function' && sc.event(x, c2)) || null; } catch (e) { return null; } };
  const lineOf = (x) => { const e = evOf(x); return (e ? [...(e.lines || []), ...(e.after || [])].find((l) => l.who === s.aid) : null) || null; };
  const label = (k) => ((evOf(view.lines) || { choices: [] }).choices.find((x) => x.c === k) || {}).t || '';
  const grade = (picked && picked.grade) || 'good'; const big = grade === 'great'; const show = SUC.events.SHOW && SUC.events.SHOW[view.id]; const stats = (k) => (show && show.st[k]) || [];
  const finish = (g) => { if (ended.current || picked) return; ended.current = true; msxSeaCommit({ run: play.at.current, setRun, view, c, grade: g, playPre, title: D.title, label: label(c) }); after(calm ? 300 : D.endMs || 900, () => { setHold(null); setPhase('shake'); }); };
  const judge = (j) => { if (hold !== null || ended.current) return; const next = [...hits, j]; const n = next.filter((x) => x === 2).length; se(j === 2 ? `hit${n}` : j ? 'good' : 'off'); try { if (j === 2 && navigator.vibrate) navigator.vibrate(18); } catch (_) { /* ふるえない端末 */ } setHits(next); setHold(j); if (next.length >= rounds) finish((D.gradeOf || msxXmGrade)(next)); else { play.keep({ c, hits: next }); after(calm ? 380 : 760, () => setHold(null)); } };
  useEffect(() => { if (saved && !D.over && saved.hits.length >= rounds) { finish((D.gradeOf || msxXmGrade)(saved.hits)); setPhase('shake'); } }, []);
  const nod = (j, ms = 520) => { setHold(j); after(calm ? 200 : ms, () => setHold(null)); }; // 遊びの途中の、助手とモンスターの反応だけ(判定の字は出さない)
  const choose = (k) => { if (phase !== 'pick') return; setC(k); play.keep({ c: k, hits: [] }); setPhase('zoom'); };
  const opened = ['open', 'grow', 'keep'].includes(phase); const panel = phase === 'grow' || phase === 'keep'; const playing = ['zoom', 'play', 'shake'].includes(phase);
  const P = { D, L, phase, c, hits, hold, big, grade, opened, panel, playing, calm, lite, fx, mon, run, stats, label, choose, judge, nod, ext, setExt, finish, src: D.src, se, after, saved, keep: (x) => play.keep({ c, ...x }), paused: play.paused, wait: play.wait };
  live.current = P;

  useEffect(() => {
    clear(); if (!L) return undefined;
    if (phase === 'in') { se('in'); after(calm ? 900 : 3300, () => setPhase('drop')); }
    if (phase === 'drop') { [0, 1, 2].forEach((i) => after(calm ? 0 : (D.dropAt || 330) + i * 210, () => { se('drop'); const b = L.box[i]; if (fx.current) (D.onDrop || ((f, q) => f.puff(q.x, q.y - 6, q.s)))(fx.current, b); })); after(calm ? 200 : 1150, () => setPhase('pick')); }
    if (phase === 'zoom') { se('pick'); after(calm ? 100 : 620, () => setPhase('play')); }
    if (phase === 'shake') { se('shake'); after(calm ? 200 : D.shakeMs || 1000, () => setPhase('open')); }
    if (phase === 'open') { se(big ? 'open' : 'open-s'); if (fx.current && D.onOpen) D.onOpen(live.current); after(calm ? 900 : big ? D.openMs || 2700 : 2100, () => setPhase('grow')); }
    if (phase === 'grow') msxSeaGrow({ after, calm, root, fx, L, setRow, se, gold: D.gold || '#ffd84a', done: () => setPhase('keep') });
    if (phase === 'keep') { setRow(9); se('keep'); }
    return clear;
  }, [phase, !!L]);

  const skip = () => { const n = MSX_SEA_STATE[phase]; if (n) setPhase(n); };
  const say = phase === 'drop' || phase === 'pick' ? lineOf(view.lines) : phase === 'keep' ? lineOf(`${view.lines}.keep`) : phase === 'grow' ? lineOf(`${view.lines}.${grade}`) : null;
  const face = hold === 2 ? 'excited' : hold === 1 ? 'happy' : hold === 0 ? 'surprise' : phase === 'shake' ? 'surprise' : phase === 'open' ? (big ? 'excited' : 'happy') : say ? say.e || 'happy' : 'happy';
  const px = (v) => `${Math.round(v * 10) / 10}px`; const word = ['w-close', 'w-nice', 'w-perfect'];
  return (
    <div ref={root} className={`msx-xm sea ${D.cls}${D.noWord ? ' stay' : ''} p-${phase}${L && L.land ? ' land' : ''}${L && L.low ? ' low' : ''}${calm ? ' calm' : ''}${lite ? ' lite' : ''}${hold !== null ? ` h${hold}` : ''}${opened && big ? ' big' : ''}${phase === 'grow' && row > 2 ? ' heal' : ''}`} style={L ? { '--h': L.H, ...(L.dn ? { '--dn': `${L.dn}px` } : {}), ...(L.sink ? { '--sink': `${L.sink}px` } : {}) } : undefined} data-msx-season-show={view.show.kind} data-msx-season-phase={phase} data-msx-season-grade={picked ? grade : ''} onClick={skip}>
      <style>{MSX_XM_CSS + MSX_SEA_CSS + D.css}</style>
      {L ? <>
        <div className="xm-cam">
          <D.Stage P={P}/>
          <div className="xm-who xm-aid" style={{ left: px(L.aid.x), top: px(L.aid.y - L.aid.h), height: px(L.aid.h) }}><i className="sd"/><img key={face} src={msxXmBody(s.aid, face)} alt="" draggable={false} data-msx-ev-wear={typeof msxWearFor === 'function' ? msxWearFor(s.aid) || 'normal' : 'normal'}/></div>
          <div ref={mon} className="xm-who xm-mon" style={{ left: px(L.mon.x), top: px(L.mon.y - L.mon.h), height: px(L.mon.h), width: px(L.mon.h) }}><i className="sd"/><i className="hl"/><div className="mv"><MsxMonArt run={run} live noPeak style={{ width: '100%', height: '100%', display: 'block', position: 'relative' }}/></div></div>
        </div>
        <div className="xm-dim"/>
        {opened ? <img className="xm-ray" src={msxXmSrc(big ? 'ray-gold' : 'ray-white')} alt="" draggable={false} style={{ left: px(L.big.x), top: px(L.big.y - L.big.s * 0.5) }}/> : null}
        <D.Main P={P}/>
        {phase === 'drop' || phase === 'pick' ? <MsxSeaTags L={L} stats={stats}/> : null}
        {phase === 'open' ? stats(c).map((x, i) => <div key={x} className={`xm-toy t${i}`} style={{ width: px(L.toyS), height: px(L.toyS), left: px(L.toy[i].x), top: px(L.toy[i].y), '--fx': px(L.big.x - L.toy[i].x), '--fy': px(L.big.y - L.big.s * 0.5 - L.toy[i].y) }}><i/><img src={D.src(`toy-${x}`)} alt="" draggable={false}/></div>) : null}
        <MsxXmFx api={fx} lite={lite} calm={calm} amb={D.amb || 'none'}/>
        {phase === 'in' ? <div className="xm-title" style={{ left: px(L.title.x), top: px(L.title.y), width: px(L.title.w) }}><img src={D.src('title')} alt={D.title} draggable={false}/></div> : null}
        {hold !== null && !D.noWord ? <img key={hits.length} className="xm-word" style={{ left: px(L.word.x), top: px(L.word.y), height: px(L.word.h) }} src={D.src(word[hold])} alt={['おしい！', 'いいね！', 'ぴったり！'][hold]} draggable={false}/> : null}
        {phase === 'open' ? <><div className="xm-flash"/><img className="xm-stamp" style={{ left: px(L.stamp.x), top: px(L.stamp.y), height: px(L.stamp.h) }} src={D.src(big ? 'w-great' : grade === 'good' ? 'w-good' : 'w-close')} alt={big ? '大成功！' : grade === 'good' ? '成功！' : 'おしい！'} draggable={false}/></> : null}
        {say && phase !== 'drop' ? <div key={phase} className="v-talk xm-talk" style={{ left: L.talk.left, right: L.talk.right, top: L.talk.top }}><span className="who">{msxAidName(s.aid)}</span><div>「{say.t.replace(/ w$/, ' w')}」</div></div> : null}
        {panel ? <MsxSeaPanel L={L} s={s} picked={picked} stats={stats(c)} row={row} calm={calm} keep={phase === 'keep'} toy={(x) => D.src(`toy-${x}`)} mem={view.show.mem} onNext={() => { if (phase === 'keep') onDone(run); else setPhase('keep'); }}/> : null}
        {phase === 'play' && play.wait ? <MsxSeaAgain onGo={() => { se('pick'); play.go(); }}/> : null}
        {['in', 'drop', 'open'].includes(phase) ? <span className="xm-skip" aria-hidden="true">▶▶</span> : null}
        <div className="xm-cur"/>
      </> : null}
    </div>
  );
}
const MSX_SEA_CSS = `
.msx-xm .sea-bg{position:absolute;left:0;top:0;width:100%;height:104%;object-fit:cover;object-position:50% 62%}.msx-xm.land .sea-bg{height:100%;object-position:50% 60%}
.msx-xm.sea.p-grow .xm-cam,.msx-xm.sea.p-keep .xm-cam{transform:translateY(-2%)}
.msx-xm.sea .xm-flash{background:#fff3c8;animation:xmFlash .7s ease-out both}
.msx-xm .sea-hit{position:absolute;inset:0;z-index:8;margin:0;padding:0;background:none;border:0;box-shadow:none;touch-action:none;cursor:pointer;min-height:0}
.msx-xm.sea.low .xm-mem{gap:6px;padding-right:6px}.msx-xm.sea .xm-mem u{white-space:nowrap}
.msx-xm.sea .xm-cnt em img{object-fit:contain}.msx-xm.sea.stay .xm-cnt{opacity:1!important}
.msx-xm .sea-bar{display:block;width:min(240px,60%);height:8px;border-radius:4px;background:#0008;overflow:hidden;box-shadow:0 0 0 2px #fff4}.msx-xm .sea-bar u{display:block;height:100%;background:linear-gradient(#ffe98a 0 50%,#ffb52a 50%);transform-origin:0 50%}
`;
