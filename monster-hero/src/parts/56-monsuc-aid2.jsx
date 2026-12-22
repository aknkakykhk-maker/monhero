// ===== モンサクの新しい助手3人の独自の仕組み(ソラシド「みんなの予定表」・きゅうこ「先読み」・えるびん「恩返し」) =====
// 決めた形と数字: docs/progress/monsuc-new-aids-2026-12-22/README.md。計算は芯(data/monhero-success.js の AID2・a2Plan・a2Write・a2See・a2Look・a2Bet・a2Trouble・a2Help)だけ。
// 育成が印 a2 を持つときだけ出る(印 RELEASE_FLAGS.monsucBeta4 が真になってから始めた育成)。印の無い育成には何も出ない。
// 保存は芯の育成の記録(a2)だけ。この部品は何も保存しない。台詞は台本(turn.aid.<助手>.*・ax3.<助手>.ep<話>.<a|b>)。
//   MsxA2Host … 育成ホームとトレーニングの場面のすぐ下の帯 + 押すと開く窓 / MSX_AIDX_UI … 低い画面の上の帯の印と、トレーニングの下の列の札
//   MsxA2Cutin … 効いたときの短いカットイン / msxA2AfterSay … 結果の場面の一言 / MsxA2ResTag … 結果の場面の札 / MsxA2Story … お話のあとの一言
const MSX_A2_NAME = Object.freeze({ sorashido: 'みんなの予定表', kyuko: '先読み', erubin: '恩返し' });
const msxA2Core = () => (typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.a2Of === 'function' ? msxSuc.SUC : null);
const msxA2On = (s) => { const C = msxA2Core(); return !!(C && s && Object.prototype.hasOwnProperty.call(MSX_A2_NAME, s.aid) && C.a2Of(s)); };
const msxA2Name = (s, i) => (s && Array.isArray(s.team) && s.team[i] ? msxMemberName(s.team[i]) : '仲間');
// 台詞。i … {cheer} に入る編成の番号
const msxA2Line = (ctx, s, key, i, who) => {
  const l = msxPickLine({ ...(ctx || {}), ...(Number.isInteger(i) ? { cheer: msxA2Name(s, i) } : {}) }, key, { who: who || s.aid });
  return l && l.t ? { t: l.t.replace(/じゃあ/g, 'じゃ\u2060あ'), e: l.e || 'normal' } : null; // 「じゃあ」を途中で折らない
};
const msxA2DayName = (d) => (d <= 0 ? '今日' : d === 1 ? '次のターン' : `${d}ターン後`);

// いまの様子(帯・印・札が同じ物を読む)。{ faces: [編成の番号], text, hot: いま押すと良いことがある, n, max }
const msxA2State = (s) => {
  const C = msxA2Core(); if (!msxA2On(s)) return null;
  if (s.aid === 'sorashido') {
    const p = C.a2Plan(s); const list = p.list; const today = list.find((w) => w.t === s.turn);
    if (today) return { faces: today.m, text: `今日の約束・${MSX_STAT_NAME[today.k]}`, sub: '今日が約束の日', hot: true, due: true };
    if (p.ok) return { faces: [], text: '新しい予定を書ける', sub: '予定を書ける', hot: true };
    if (list.length) return { faces: list[0].m, text: `${msxA2DayName(list[0].t - s.turn)}・${MSX_STAT_NAME[list[0].k]}`, sub: msxA2DayName(list[0].t - s.turn), hot: false };
    const d = p.next - s.turn; return { faces: [], text: d > 0 ? `次に書けるのは${msxA2DayName(d)}` : '予定は書けない', sub: d > 0 ? `あと${d}ターン` : '終わり', hot: false };
  }
  if (s.aid === 'kyuko') {
    const v = C.a2See(s);
    if (v.bet) { const d = v.bet.t - s.turn; return { faces: [], text: `勝負は${msxA2DayName(d)}・${MSX_STAT_NAME[v.bet.k]}`, sub: d <= 0 ? '今日が勝負' : msxA2DayName(d), hot: d <= 0, due: d <= 0 }; }
    if (v.on) return { faces: [], text: s.a2.l && s.a2.l.done === 1 ? '勝負は終わった' : '勝負の日を決められる', sub: s.a2.l && s.a2.l.done === 1 ? '勝負は終わり' : '勝負を決める', hot: !(s.a2.l && s.a2.l.done === 1) };
    return v.ok ? { faces: [], text: '3ターン先まで読める', sub: 'いま使える', hot: true } : { faces: [], text: v.used ? '次の期にまた使える' : 'いまは使えない', sub: v.used ? '次の期に' : 'いまは不可', hot: false };
  }
  const q = C.a2Trouble(s); const guests = C.a2Guests(s); const n = Array.isArray(s.a2.h) ? s.a2.h.length : 0;
  if (q) return { faces: [q.i], text: `${msxA2Name(s, q.i)}が困っている`, sub: '困っている仲間', hot: q.ok, n };
  if (guests.length) return { faces: guests, text: '次のトレーニングに来てくれる', sub: `${guests.length}体が来る`, hot: true, due: true, n };
  return { faces: [], text: `助けた仲間 ${n}/${s.team.length}`, sub: `助けた ${n}/${s.team.length}`, hot: false, n };
};

const MSX_A2_CSS = `
.msx .msx-a2-bar{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;max-height:48px;margin:4px 0 0;padding:4px 12px;border-radius:12px;box-sizing:border-box;background:#1e1a36;border:1px solid #3b3566;color:#fff;font-size:13px;font-weight:800;text-align:left;flex:0 0 auto}
.msx button.mhg-tap.msx-a2-bar::after{left:auto;top:auto;right:0;bottom:0;width:18px;height:18px;min-width:0;min-height:0;transform:none}
.msx .msx-a2-bar.hot{border:2px solid var(--a2)}
.msx .msx-a2-bar .t{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msx .msx-a2-ki .e{font-style:normal}.msx.lk .lk-strip.msx-a2-bar{min-height:44px}
.msx .msx-a2-fc{display:inline-flex;flex:none;gap:2px}.msx .msx-a2-fc img{width:28px;height:28px;object-fit:contain}
@media (max-height:700px){.msx .msx-a2-bar{display:none}}.msx.land .msx-a2-bar{display:none}
.msx.land .msx-a2 .v-sayrow{display:none} /* 横の低い画面は、表と来る仲間を先に見せる */
.msx .msx-a2{display:flex;flex-direction:column;gap:8px;overflow:hidden}.msx .msx-a2>*{flex:none}
.msx .msx-a2 .in-b{position:relative;flex:0 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:8px}.msx .msx-a2 .in-b>*{flex:none}
.msx .msx-a2 .in-b.more{-webkit-mask-image:linear-gradient(#000 calc(100% - 28px),#0003);mask-image:linear-gradient(#000 calc(100% - 28px),#0003)}
.msx .msx-a2 .in-b.more+.a2-ft::before{content:'▼';position:absolute;left:50%;top:-20px;transform:translateX(-50%);font-size:13px;line-height:1;color:#fde047;text-shadow:0 1px 3px #000;pointer-events:none}
.msx .msx-a2 h3{margin:0;font-size:16px}
.msx .msx-a2 h4{margin:4px 0 0;font-size:13px;font-weight:900;color:#fff}
.msx .msx-a2 .g{display:grid;gap:4px}
.msx .msx-a2 .c{min-height:44px;min-width:0;padding:4px 2px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;font-size:11px;font-weight:800;line-height:1.3;text-align:center}
.msx .msx-a2 .c.sel{border:2px solid #fde047;padding:3px 1px}
.msx .msx-a2 .c{position:relative}.msx .msx-a2 .c.in{border:2px solid #34d399;padding:3px 1px}
.msx .msx-a2 .c.in::before{content:'済';position:absolute;right:4px;top:4px;width:20px;height:20px;border-radius:50%;background:#15803d;color:#fff;font-size:11px;font-weight:900;line-height:20px;text-align:center}
.msx .msx-a2 button.c:disabled{opacity:1;filter:none;color:#cbd5e1;border-color:#2c2850;background:#16122e}.msx .msx-a2 button.c:disabled img{opacity:.45}
.msx .msx-a2 .c img{display:block;width:40px;height:40px;margin:0 auto;object-fit:contain}
.msx .msx-a2 .c .n{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msx .msx-a2 .c b{display:block;font-size:16px;line-height:1.2;font-variant-numeric:tabular-nums}
.msx .msx-a2 .c b.top{color:#fde047}.msx .msx-a2 .c b.zero{color:#94a3b8}
.msx .msx-a2 .hd{align-self:center;justify-self:center;font-size:11px;font-weight:800;color:#cbd5e1;text-align:center;white-space:nowrap}
/* 先読みの表: 縦は能力を行に(名前まで読める)、横は能力を列に */
.msx .msx-a2 .bd{display:grid;gap:4px;grid-auto-flow:column;grid-template-rows:20px repeat(6,44px);grid-template-columns:5.6em repeat(3,minmax(0,1fr))}
.msx .msx-a2 .bd .st{justify-self:start;color:#fff}
.msx.land .msx-a2 .bd{grid-auto-flow:row;grid-template-rows:none;grid-template-columns:5em repeat(6,minmax(0,1fr))}.msx.land .msx-a2 .bd .st{justify-self:center}
.msx .msx-a2 .fcs{display:flex;flex-wrap:wrap;gap:4px;min-height:32px;align-items:center;font-size:13px;font-weight:800}.msx .msx-a2 .fcs img{width:32px;height:32px;object-fit:contain}
.msx .msx-a2 .who{align-self:center;width:152px;height:min(152px,24vh);overflow:hidden;border-radius:14px;border:1px solid var(--a2);background:var(--a2d)}.msx .msx-a2 .who img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.msx .msx-a2 .nar{margin:0;font-size:13px;font-weight:700;line-height:1.5;color:#e2e8f0}
.msx .msx-a2 .a2-ft{display:flex;gap:8px;position:relative}.msx .msx-a2 .a2-ft>*{flex:1 1 0;min-width:0}
.msx .msx-a2 .a2-ft button.mhg-plate{font-size:13px}
.msx .msx-a2-cut{position:absolute;inset:0;z-index:45;display:flex;align-items:center;background:#0b0920b3}
.msx .msx-a2-cut .in{display:flex;align-items:center;gap:12px;width:100%;padding:12px 16px;background:var(--a2d);border-top:2px solid var(--a2);border-bottom:2px solid var(--a2);color:#fff;animation:msxA2In .18s ease-out}
.msx .msx-a2-cut img.a{width:88px;height:88px;object-fit:contain;flex:none}
.msx .msx-a2-cut img.a.st{width:116px;height:128px;margin:-20px 0 -12px;object-position:50% 100%} /* 枠なしで出すので、手まで全部入っている立ち絵(顔の丸用の切り抜きは手が切れる) */
.msx .v-sayrow .bub,.msx .msx-a2-cut .ln{word-break:auto-phrase} /* 語の途中で折らない */
.msx .msx-a2-cut .nm{font-size:20px;font-weight:900}.msx .msx-a2-cut .ln{font-size:13px;font-weight:800;line-height:1.5}
@keyframes msxA2In{from{transform:translateX(-24px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.msx .msx-a2-cut .in{animation:none}}
.msx.lk .lk-mini{display:none} /* 結果の画面など、助手の見た目の帯が無い場面で印だけが裸で出ないように */
.msx .msx-a2-res{position:absolute;left:2cqw;top:5cqh;z-index:6;white-space:nowrap;padding:4px 12px;border-radius:12px;background:var(--a2d);border:1px solid var(--a2);color:#fff;font-size:min(13px,3.2cqw);font-weight:900}
`;
// 新しい見た目(素材の板・56-monsuc-kit.jsx)のとき。素材と字の色は、あちらの1つの表(--k-*・--kc-*)から取る
const MSX_A2_KIT_CSS = `
.msx.kit.lk[data-msx-view="play"] .lk-strip.msx-a2-bar{min-height:44px}
.msx.kit .msx-a2-ki .e{display:none}
.msx.kit .msx-a2 .a2-ft .mhg-gain{-webkit-text-stroke:0;font-size:11px}
.msx.kit .msx-a2 .c.c{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;color:var(--kc-board);text-shadow:none}
.msx.kit .msx-a2 .c.c.sel{border-image-source:var(--k-boardtag);color:#6b1504;padding:4px 2px}
.msx.kit .msx-a2 .c.c.in{padding:4px 2px}
.msx.kit .msx-a2 button.c.c:disabled{border-image-source:var(--k-boardoff);color:#f1efe8}
.msx.kit .msx-a2 .c b.top{color:#b91c1c}.msx.kit .msx-a2 .c b.zero{color:#7a6a55}
.msx.kit .msx-a2 .a2-ft button.mhg-plate.thin{border-image:var(--k-foot) 40 fill/12px stretch!important;color:var(--kc-foot);-webkit-text-stroke:0;text-shadow:0 2px 0 #2b1405}
.msx.kit .msx-a2 .a2-ft button.mhg-plate::before{display:none}
.msx.kit .msx-a2 .who{border:9px solid;border-image:var(--k-frame) 62/14px stretch;border-radius:0}
.msx.kit .msx-a2-cut .in{background:none;border:13px solid;border-image:var(--k-foot) 40 fill/14px stretch;padding:6px 10px}
.msx.kit .msx-a2-res{background:none;border:1px solid;border-image:var(--k-boardtag) 40 fill/10px stretch;border-radius:0;color:#6b1504;padding:4px 9px}
`;
let msxA2CssDone = false;
const msxA2EnsureCss = () => {
  if (msxA2CssDone || typeof document === 'undefined') return;
  msxA2CssDone = true;
  const el = document.createElement('style'); el.setAttribute('data-msx-a2-css', '1'); el.textContent = MSX_A2_CSS + MSX_A2_KIT_CSS; document.head.appendChild(el);
};
// 差し色は助手の見た目の表(56-monsuc-aidlook.jsx)から取る
// 能力の印。新しい見た目(56-monsuc-kit.jsx)では data-ki の描いた印だけにして記号を隠し(下の CSS)、前の見た目では今までの記号
const MsxA2Stat = ({ k, name = true, sp = ' ' }) => <span className="msx-a2-ki" data-ki={k} aria-label={name ? undefined : MSX_STAT_NAME[k]}><i className="e">{MSX_STAT_ICON[k]}</i>{name ? `${sp}${MSX_STAT_NAME[k]}` : ''}</span>;
const msxA2Vars = (aid) => { const t = typeof MSX_AIDLOOK !== 'undefined' ? MSX_AIDLOOK[aid] : null; return { '--a2': t ? t.main : '#fb923c', '--a2d': t ? t.deep : '#1e1a36' }; };
const MsxA2Faces = ({ s, ids }) => (ids && ids.length ? <span className="msx-a2-fc">{ids.map((i) => (s.team[i] ? <MsxMonFace key={i} species={s.team[i].species} colors={s.team[i].colors} alt={msxA2Name(s, i)}/> : null))}</span> : null);

// 窓の枠(題 → 中身 → 足のボタン)
function MsxA2Sheet({ s, title, onClose, foot, children }) {
  // 中身だけを送り、足のボタンは動かさない。下にまだ続きがあるあいだは ▼ の印を出す
  const ref = useRef(null); const [more, setMore] = useState(false);
  const see = () => { const e = ref.current; if (e) setMore(e.scrollHeight - e.scrollTop - e.clientHeight > 8); };
  useEffect(() => { see(); window.addEventListener('resize', see); return () => window.removeEventListener('resize', see); });
  return (
    <div className="msx-ov msx-fade" data-msx-a2-sheet={s.aid} onClick={onClose}>
      <div className="msx-sheet msx-a2" role="dialog" aria-modal="true" aria-label={title || MSX_A2_NAME[s.aid]} style={msxA2Vars(s.aid)} onClick={(e) => e.stopPropagation()}>
        <h3>{title || MSX_A2_NAME[s.aid]}</h3>
        <div className={`in-b${more ? ' more' : ''}`} ref={ref} onScroll={see}>{children}</div>
        <div className="a2-ft"><PlateButton thin data-msx-a2-close onClick={onClose}>閉じる</PlateButton>{foot || null}</div>
      </div>
    </div>
  );
}

// ソラシド: 仲間(2体まで)→ それぞれの日とトレーニング。同じ日に2体なら、トレーニングは同じになる
function MsxA2Plan({ s, ctx, apply, onClose }) {
  const C = msxA2Core(); const p = C.a2Plan(s);
  const [rows, setRows] = useState([]); // [{ i, t, k }]
  const [cur, setCur] = useState(0);
  if (!p.ok) return (
    <MsxA2Sheet s={s} onClose={onClose}>
      {p.list.length ? p.list.map((w) => <div className="fcs" key={w.t} data-msx-a2-plan-row={w.t}>{w.m.map((i) => <MsxMonFace key={i} species={s.team[i].species} colors={s.team[i].colors}/>)}<span>{msxA2DayName(w.t - s.turn)}・{MSX_STAT_NAME[w.k]}</span></div>)
        : <p className="nar">いまは予定がない</p>}
      {p.next > s.turn && p.next <= msxSuc.core.TOTAL_TURNS ? <p className="nar">次に書けるのは{msxA2DayName(p.next - s.turn)}</p> : null}
    </MsxA2Sheet>);
  const at = Math.min(cur, Math.max(0, rows.length - 1)); const r = rows[at];
  const pick = (i) => {
    const has = rows.findIndex((x) => x.i === i);
    if (has >= 0) { if (has === at) { setRows(rows.filter((x) => x.i !== i)); setCur(0); } else setCur(has); return; } // もう一度押すと外れる
    if (rows.length >= p.max) return;
    setRows([...rows, { i, t: null, k: null }]); setCur(rows.length);
  };
  const setDay = (t) => { const mate = rows.find((x, j) => j !== at && x.t === t && x.k); setRows(rows.map((x, j) => (j === at ? { ...x, t, k: mate ? mate.k : x.k } : x))); };
  const setStat = (k) => setRows(rows.map((x, j) => (j === at || (r.t !== null && x.t === r.t) ? { ...x, k } : x)));
  const ready = rows.length > 0 && rows.every((x) => x.t !== null && x.k);
  const save = () => {
    const by = {}; rows.forEach((x) => { by[x.t] = by[x.t] || { t: x.t, k: x.k, m: [] }; by[x.t].m.push(x.i); });
    apply(C.a2Write(s, Object.values(by))); onClose();
  };
  const say = msxA2Line(ctx, s, 'turn.aid.sorashido.write');
  return (
    <MsxA2Sheet s={s} onClose={onClose} foot={<PlateButton tone="orange" disabled={!ready} data-msx-a2-write onClick={save}>予定に書く</PlateButton>}>
      {say ? <MsxSay aid={s.aid} ex={say.e} text={say.t}/> : null}
      <h4>だれを呼ぶ({p.max}体まで)</h4>
      <div className="g" style={{ gridTemplateColumns: `repeat(${s.team.length > 6 ? 4 : 3},minmax(0,1fr))` }}>{s.team.map((m, i) => { const x = rows.find((y) => y.i === i); return (
        <button type="button" key={i} className={`c${r && r.i === i ? ' sel' : x ? ' in' : ''}`} aria-pressed={!!x} disabled={!x && rows.length >= p.max} data-msx-a2-mon={i} onClick={() => pick(i)}>
          <MsxMonFace species={m.species} colors={m.colors}/><span className="n">{msxA2Name(s, i)}</span><span className="n">{x ? (x.t !== null && x.k ? <>{msxA2DayName(x.t - s.turn)} <MsxA2Stat k={x.k} name={false}/></> : '選択中') : rows.length >= p.max ? `${p.max}体まで` : '—'}</span></button>); })}</div>
      <h4>来てほしい日</h4>
      <div className="g" style={{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>{p.days.map((t) => <button type="button" key={t} className={`c${r && r.t === t ? ' sel' : ''}`} disabled={!r} data-msx-a2-day={t} onClick={() => setDay(t)}>{msxA2DayName(t - s.turn)}</button>)}</div>
      <h4>トレーニング</h4>
      <div className="g" style={{ gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }}>{MSX_STATS.map((k) => <button type="button" key={k} className={`c${r && r.k === k ? ' sel' : ''}`} disabled={!r} data-msx-a2-stat={k} onClick={() => setStat(k)}><MsxA2Stat k={k}/></button>)}</div>
    </MsxA2Sheet>
  );
}

// きゅうこ: 先を読む → 3ターンぶんの集まり(来る数)の表。升を押すと来る仲間の顔 → 勝負の日に決める
function MsxA2See({ s, ctx, apply, onClose }) {
  const C = msxA2Core(); const v = C.a2See(s);
  const [sel, setSel] = useState(v.bet);
  if (!v.on) {
    const say = msxA2Line(ctx, s, v.used ? 'turn.aid.kyuko.used' : 'turn.aid.kyuko.quiet');
    return (
      <MsxA2Sheet s={s} onClose={onClose} foot={v.ok ? <PlateButton tone="orange" data-msx-a2-look onClick={() => apply(C.a2Look(s))}>先を読む</PlateButton> : null}>
        {v.used && say ? <MsxSay aid={s.aid} ex={say.e} text={say.t}/> : null}
        {v.ok ? <p className="nar">今日から{C.AID2.kyuko.ahead}ターンの集まりが見える</p> : v.used ? null : <p className="nar">いまは読めない</p>}
        <p className="nar">使えるのは、期ごとに1回</p>
      </MsxA2Sheet>);
  }
  const done = !!(s.a2.l && s.a2.l.done === 1);
  const hit = sel ? v.boards.find((b) => b.t === sel.t) : null; const ids = hit ? hit.cards[sel.k] || [] : [];
  const top = Math.max(0, ...v.boards.map((b) => Math.max(...MSX_STATS.map((k) => (b.cards[k] || []).length))));
  const same = sel && v.bet && v.bet.t === sel.t && v.bet.k === sel.k;
  const say = msxA2Line(ctx, s, 'turn.aid.kyuko.look');
  return (
    <MsxA2Sheet s={s} onClose={onClose} foot={done ? null : <PlateButton tone="orange" disabled={!sel || same} data-msx-a2-bet onClick={() => apply(C.a2Bet(s, sel.t, sel.k))}>{same ? '勝負の日に決めた' : 'ここで勝負'}</PlateButton>}>
      {say ? <MsxSay aid={s.aid} ex={say.e} text={say.t}/> : null}
      <div className="bd" data-msx-a2-board>
        <span/>{MSX_STATS.map((k) => <span key={k} className="hd st"><MsxA2Stat k={k}/></span>)}
        {v.boards.map((b) => <React.Fragment key={b.t}><span className="hd">{msxA2DayName(b.t - s.turn)}</span>
          {MSX_STATS.map((k) => { const n = (b.cards[k] || []).length; const on = !!(sel && sel.t === b.t && sel.k === k);
            return <button type="button" key={k} className={`c${on ? ' sel' : ''}`} aria-pressed={on} aria-label={`${msxA2DayName(b.t - s.turn)} ${MSX_STAT_NAME[k]} ${n}体`} data-msx-a2-cell={`${b.t}-${k}`} onClick={() => setSel({ t: b.t, k })}><b className={n && n === top ? 'top' : n ? '' : 'zero'}>{n}</b></button>; })}</React.Fragment>)}
      </div>
      <div className="fcs" data-msx-a2-who>{sel ? <><span>{msxA2DayName(sel.t - s.turn)}・{MSX_STAT_NAME[sel.k]}</span>{ids.length ? ids.map((i) => <MsxMonFace key={i} species={s.team[i].species} colors={s.team[i].colors}/>) : <span>だれも来ない</span>}</> : '数は来る仲間の数'}</div>
    </MsxA2Sheet>
  );
}

// えるびん: 困っている仲間 → 助ける / やめておく。助けたあとは、その場で上がった物を出す
function MsxA2Help({ s, ctx, apply, onClose }) {
  const C = msxA2Core(); const q = C.a2Trouble(s);
  const [done, setDone] = useState(null);
  if (done) {
    const l = msxA2Line(ctx, s, 'turn.aid.erubin.helped', done.i);
    return (
      <MsxA2Sheet s={s} onClose={onClose}>
        <div className="who"><MsxMonFace species={s.team[done.i].species} colors={s.team[done.i].colors}/></div>
        <p className="nar" data-msx-a2-helped>{msxA2Name(s, done.i)}の親密度 +{done.bond} ・ {MSX_STAT_NAME[done.stat]} +{done.up}</p>
        {l ? <MsxSay aid={s.aid} ex={l.e} text={l.t}/> : null}
        <p className="nar">{done.all ? '全員を助けた。次のトレーニングに仲のいい3体がそろう' : '次のトレーニングについてきてくれる'}</p>
      </MsxA2Sheet>);
  }
  if (!q) {
    const h = Array.isArray(s.a2.h) ? s.a2.h : [];
    return (
      <MsxA2Sheet s={s} onClose={onClose}>
        <h4>助けた仲間 {h.length}/{s.team.length}</h4>
        <div className="g" style={{ gridTemplateColumns: `repeat(${s.team.length > 6 ? 4 : 3},minmax(0,1fr))` }}>{s.team.map((m, i) => <div key={i} className="c" style={{ opacity: h.includes(i) ? 1 : 0.5 }}><MsxMonFace species={m.species} colors={m.colors}/><span className="n">{msxA2Name(s, i)}</span><span className="n">{h.includes(i) ? '助けた' : '—'}</span></div>)}</div>
        <p className="nar">{C.AID2.erubin.every}ターンごとに、困っている仲間が見つかる</p>
      </MsxA2Sheet>);
  }
  const key = `turn.aid.erubin.trouble.${q.kind}`; const nar = msxA2Line(ctx, s, key, q.i, 'narr'); const say = msxA2Line(ctx, s, key, q.i);
  return (
    <MsxA2Sheet s={s} onClose={onClose} foot={<PlateButton tone="orange" gain={`体力−${q.hp}`} disabled={!q.ok} data-msx-a2-help onClick={() => { const r = C.a2Help(s); if (apply(r)) setDone(r.out); }}>助ける</PlateButton>}>
      <div className="who"><MsxMonFace species={s.team[q.i].species} colors={s.team[q.i].colors}/></div>
      {nar ? <p className="nar">{nar.t}</p> : null}
      {say ? <MsxSay aid={s.aid} ex={say.e} text={say.t}/> : null}
      {q.ok ? null : <p className="nar">体力が足りない</p>}
    </MsxA2Sheet>
  );
}

// 帯と窓。育成ホームとトレーニングの場面のすぐ下に1つ置く。低い画面では帯を隠し、上の帯の印とトレーニングの札から開く
let msxA2OpenCur = null;
function MsxA2Host({ run, setRun, ctx }) {
  msxA2EnsureCss();
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setOpen(true); msxA2OpenCur = f; return () => { if (msxA2OpenCur === f) msxA2OpenCur = null; }; }, []);
  const s = run && run.s; if (!msxA2On(s)) return null;
  const st = msxA2State(s);
  const apply = (r) => { if (!(r && r.out && r.out.ok)) return false; setRun({ ...run, s: r.state }); return true; };
  const Sheet = s.aid === 'sorashido' ? MsxA2Plan : s.aid === 'kyuko' ? MsxA2See : MsxA2Help;
  return (<>
    <TapCard className={`lk-strip msx-a2-bar${st.hot ? ' hot' : ''}`} markColor="var(--a2)" style={msxA2Vars(s.aid)} data-msx-a2-bar={s.aid} aria-label={`${MSX_A2_NAME[s.aid]} ${st.text}`} onClick={() => setOpen(true)}><MsxA2Faces s={s} ids={st.faces}/><span className="t">{st.text}</span></TapCard>
    {open ? <Sheet s={s} ctx={ctx} apply={apply} onClose={() => setOpen(false)}/> : null}
  </>);
}

if (typeof MSX_AIDX_UI !== 'undefined' && MSX_AIDX_UI && typeof MSX_AIDX_UI === 'object') {
  const MSX_A2_MARK = { sorashido: '約束', kyuko: '勝負', erubin: '恩' };
  Object.keys(MSX_A2_NAME).forEach((aid) => {
    MSX_AIDX_UI[aid] = {
      // 帯は MsxA2Host が出すので、ここは低い画面の印だけ(miniOnly)
      gauge: (s) => { const st = msxA2State(s); return st ? { kind: 'pips', n: st.hot ? 1 : 0, max: 1, ready: st.hot, mini: st.due ? '' : 'まだ', miniOnly: true } : null; },
      button: (s) => { const st = msxA2State(s); return st ? { label: MSX_A2_NAME[aid], name: MSX_A2_NAME[aid], sub: st.sub, mark: MSX_A2_MARK[aid], on: !!st.due, onPress: () => { if (msxA2OpenCur) msxA2OpenCur(); } } : null; },
    };
  });
}

// 効いたときのカットイン。押すととばせる。動きを減らす設定では短い
const msxA2CutOf = (s, o) => {
  if (!s || !o || !msxA2On(s)) return null;
  if (o.rescue && Number.isInteger(o.rescue.i)) return { key: 'turn.aid.erubin.rescue', i: o.rescue.i, title: '助けた仲間が駆けつけた' };
  if (o.a2 && o.a2.kind === 'day') return { key: 'turn.aid.sorashido.cut', title: '約束の日' };
  if (o.a2 && o.a2.kind === 'bet') return { key: 'turn.aid.kyuko.cut', title: '勝負の日' };
  if (o.a2 && o.a2.kind === 'all') return { key: 'turn.aid.erubin.cut', title: 'みんなの恩返し' };
  return null;
};
function MsxA2Cutin({ s, o, ctx, onDone }) {
  msxA2EnsureCss();
  const ref = useRef(false); const finish = () => { if (ref.current) return; ref.current = true; onDone(); };
  const c = msxA2CutOf(s, o);
  useEffect(() => { const t = setTimeout(finish, !c ? 0 : msxArrReduced() ? 400 : 1200); return () => clearTimeout(t); }, []);
  if (!c) return null;
  const l = msxA2Line(ctx, s, c.key, c.i);
  return (
    <div className="msx-a2-cut" data-msx-a2-cut={s.aid} style={msxA2Vars(s.aid)} onClick={finish}>
      <div className="in">{Number.isInteger(c.i) ? <MsxMonFace className="a" species={s.team[c.i].species} colors={s.team[c.i].colors}/> : <img className="a st" src={msxBody(s.aid, l ? l.e : 'excited')} alt=""/>}
        <div><div className="nm">{c.title}</div>{l ? <div className="ln">{l.t}</div> : null}</div></div>
    </div>
  );
}
// カットインのあと、結果の場面で助手の吹き出しに出す一言。{ t, e } か null
const msxA2AfterSay = (ctx, s, o) => {
  if (!s || !o || !msxA2On(s) || !(o.a2 || o.rescue)) return null;
  const k = o.a2 && o.a2.kind;
  if (k === 'day') return msxA2Line(ctx, s, 'turn.aid.sorashido.day');
  if (k === 'bet') return msxA2Line(ctx, s, 'turn.aid.kyuko.day');
  if (k === 'all') return msxA2Line(ctx, s, 'turn.aid.erubin.all');
  if (o.rescue) return msxA2Line(ctx, s, 'turn.aid.erubin.rescue', o.rescue.i);
  return k === 'follow' && Array.isArray(o.a2.who) ? msxA2Line(ctx, s, 'turn.aid.erubin.follow', o.a2.who[0]) : null;
};
function MsxA2ResTag({ s, o }) {
  const c = msxA2CutOf(s, o); if (!c) return null;
  msxA2EnsureCss();
  return <div className="msx-a2-res msx-pop" data-msx-a2-res style={msxA2Vars(s.aid)}>{s.aid === 'erubin' ? '恩返し' : c.title}</div>;
}
// お話の結果: 1話のあとは仕組みの紹介(行を順に全部)、1〜3話は選び方ごとの一言
function MsxA2Story({ s, ep, ctx }) {
  if (!msxA2On(s) || ![1, 2, 3].includes(ep)) return null;
  const se = msxSuc && msxSuc.script; let ev = null;
  if (ep === 1) { try { ev = se && typeof se.event === 'function' ? se.event(`turn.aid.${s.aid}.intro`, { ...(ctx || {}), aid: s.aid }) : null; } catch (_) { ev = null; } }
  const c = String(s.a2.c || '').charAt(ep - 1); const l = c === 'a' || c === 'b' ? msxA2Line(ctx, s, `ax3.${s.aid}.ep${ep}.${c}`) : null;
  const rows = ev && Array.isArray(ev.lines) ? ev.lines : [];
  if (!rows.length && !l) return null;
  return <div className="v-log" data-msx-a2-story={ep}><b className="ga">{ep === 1 ? `${msxAidName(s.aid)}の${MSX_A2_NAME[s.aid]}` : msxAidName(s.aid)}</b>{rows.map((x, i) => <div key={i}>{x.who === 'narr' ? x.t : `「${x.t}」`}</div>)}{l ? <div>「{l.t}」</div> : null}</div>;
}
