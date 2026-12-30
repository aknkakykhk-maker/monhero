// ビートクエスト: 「ガッツをためる」と「何もしない」の回復を、戦いの画面の上で見せる(社長 r1226-253)。体に光と音符が集まる → 足もとに輪 → ガッツの帯がぐんと伸びる → 「ガッツ +45」
//   見た目と音だけ。戻る量・番の進みには触れない。体の絵は動かさず、光のふちだけ付ける。押すと飛ばせる
//   出している間は、戦いの画面を「1手前の並び」のまま見せる(次の子が前に出て、ためた子が後ろへ下がってしまうため)
// 戦闘の記録には加えない。新しく返した記録オブジェクトに、その一手で実際に変わった
// 区間だけを関連づける。予測・履歴の読直しから表示が生まれることはない。
const BEAT_QUEST_GAUGE_FRAMES = new WeakMap();
const beatQuestGaugeTrace = b => {
  const read = s => s.members.map(m => Number.isFinite(m.guts) ? m.guts : null);
  let val = read(b), rows = [];
  return { mark(why,s) { const next = read(s); if (next.some((g,i)=>g != null && val[i] != null && g !== val[i])) rows.push({why,from:val,to:next}); val = next; },
    save(log) { if (log && rows.length) BEAT_QUEST_GAUGE_FRAMES.set(log,rows); rows = []; } };
};
const beatQuestGaugePhases = log => (log && BEAT_QUEST_GAUGE_FRAMES.get(log) || []).filter(x=>x.why!=='rest' && x.why!=='idle');
const beatQuestGaugeCaption = {cost:'消費',effect:'技',round:'ラウンド',extra:'追加',rest:'ためる',idle:'待機'};
const BeatQuestGutsBands = ({ b, phases, ms, big }) => {
  // 同じ時刻→進み具合を全員で共有する。1人ずつの待ち時間は作らない。
  const [elapsed,setElapsed] = React.useState(0);
  React.useEffect(()=>{ const start=performance.now();let raf; const tick=()=>{const t=performance.now()-start;setElapsed(t);if(t<ms-100)raf=requestAnimationFrame(tick);};raf=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(raf);},[ms]);
  if (!phases.length) return null;
  const slice=(ms-130)/phases.length, stage=Math.max(0,Math.min(phases.length-1,Math.floor((elapsed-35)/slice))), ph=phases[stage], frac=Math.max(0,Math.min(1,(elapsed-35-stage*slice)/(slice*0.58))), sign=v=>(v>0?'+':'−')+Math.abs(v), valid=(a,z)=>Number.isFinite(a)&&Number.isFinite(z)&&a!==z;
  return <div className={'bqg-bands'+(big?' big':'')} data-bq-guts-changes role="group" aria-label="ガッツの変化">
    <div className="bqg-label">{big?'ガッツ':'ラウンドのガッツ回復'}</div><div className="bqg-party">{b.members.map((m,i)=>{
      const list=phases.filter(x=>valid(x.from[i],x.to[i]));if(!list.length)return null;
      const a=ph.from[i],z=ph.to[i],v=Math.round(a+(z-a)*frac),name=m.name||beatQuestMonName(m.sp);
      return <div className="bqg-mem" key={i} data-bq-guts-member={i} aria-label={name+' '+list.map(x=>beatQuestGaugeCaption[x.why]+' '+x.from[i]+'から'+x.to[i]).join('、')}>
        <span>{name}</span><div className="bqg-amounts">{list.map((x,j)=><em key={j} className={x===ph?'active':''}><small>{beatQuestGaugeCaption[x.why]}</small>{sign(x.to[i]-x.from[i])}</em>)}</div>
        <div className="bqg-line"><i style={{width:v+'%'}} /></div><b className="bqg-num">{v}</b></div>;
    })}</div></div>;
};
const BEAT_QUEST_CHARGE_T = Object.freeze({ full: { hit: 430, end: 960 }, short: { hit: 180, end: 460 } });
const BEAT_QUEST_CHARGE_SEEN = { key: '' };
// 出すか。prev … 1手前の戦い・b … 今の戦い。返す物 { key, kind, who: [{ i, g0, g1, h0, h1 }], view 見せておく戦い }。周回・演出「なし」・開き直した時は null
const beatQuestChargeOf = (prev, b, key) => {
  if (!b || !b.log.length || !prev || BEAT_QUEST_CHARGE_SEEN.key === key || prev.log.length >= b.log.length || (prev.run && b.run && prev.run.step !== b.run.step) || (b.run && b.run.lap) || beatQuestFxLen() === 'none') return null;
  const last = b.log[b.log.length - 1], idle = last.k === 'foe' && b.log.length > 1 && b.log[b.log.length - 2].k === 'idle' && b.log.length - prev.log.length === 2, num = (v, d) => (Number.isFinite(v) ? v : d);
  if (last.k !== 'rest' && !idle) return null;
  const G = BEAT_QUEST_GUTS_MAX, gain = idle ? num(b.log[b.log.length - 2].g, 0) : 0;
  const who = prev.members.map((m, i) => ({ i, g0: num(m.guts, G), g1: idle ? Math.min(G, num(m.guts, G) + gain) : Math.min(G, num(m.guts, G) + num(last.v, 0)), h0: m.hp, h1: idle && Array.isArray(last.h0) ? num(last.h0[i], m.hp) : m.hp })).filter((x) => (idle ? prev.members[x.i].hp > 0 && (x.g1 > x.g0 || x.h1 > x.h0) : x.i === last.i && (x.g1 !== x.g0 || x.h1 !== x.h0)));
  if (!who.length) return null;
  return { key, kind: idle ? 'idle' : 'rest', who, view: { ...prev, members: prev.members.map((m, i) => { const w = who.find((x) => x.i === i); return w ? { ...m, guts: w.g1, hp: w.h1 } : m; }) } };
};
const BeatQuestCharge = ({ charge, onDone }) => {
  const ref = React.useRef(null), cv = React.useRef(null), done = React.useRef(false), fix = React.useRef(null), T = BEAT_QUEST_CHARGE_T[beatQuestFxLen() === 'short' ? 'short' : 'full'];
  const end = () => { if (done.current) return; done.current = true; if (fix.current) fix.current(); BEAT_QUEST_CHARGE_SEEN.key = charge.key; onDone(); };
  React.useLayoutEffect(() => {
    const el = ref.current, root = el.closest('[data-beat-quest-battle]'), figs = root ? [...root.querySelectorAll('.bqp-allies>.f')] : [], mems = root ? [...root.querySelectorAll('[data-beat-quest-mem]')] : [], anims = [], timers = [], held = []; let id = 0, dead = false;
    // 数字はじかに書き換えるので、終わる時(途中で押された時も)は、必ず終わりの数字へ戻す。戻さないと、画面の側は書き終えたつもりで、古い数字が残る
    fix.current = () => { fix.current = null; timers.forEach(clearTimeout); held.forEach(([n, v]) => { n.textContent = String(v); }); };
    const still = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })(), go = (n, f, o) => { if (n && n.animate) anims.push(n.animate(f, { fill: 'both', ...o })); }, at = (ms, f) => timers.push(setTimeout(f, ms)), pct = (v, m) => `${Math.max(0, Math.min(100, v / Math.max(1, m) * 100))}%`;
    const R0 = beatQuestCoachRectOf(el), box = (n) => { const r = beatQuestCoachRectOf(n); return { x: r.left - R0.left, y: r.top - R0.top, w: r.width, h: r.height }; };
    charge.who.forEach((w) => {
      const m = mems[w.i], f = figs[w.i], img = f && f.querySelector('img,canvas');
      // 帯と数字: 集まり切った瞬間に、ぐんと伸びる
      const bar = m && m.querySelector('.gt .bqv-bar'), fill = bar && bar.querySelector('i'), num = m && m.querySelector('.gt b'), G = BEAT_QUEST_GUTS_MAX, grow = Math.min(260, T.end - T.hit - 60);
      go(fill, [{ width: pct(w.g0, G), offset: 0 }, { width: pct(w.g0, G), offset: T.hit / (T.hit + grow) }, { width: pct(w.g1, G), offset: 1, easing: 'cubic-bezier(.2,1.4,.4,1)' }], { duration: T.hit + grow });
      if (num) { held.push([num, w.g1]); num.textContent = String(w.g0); for (let k = 1; k <= 6; k++) at(T.hit + grow * k / 6, () => { num.textContent = String(Math.round(w.g0 + (w.g1 - w.g0) * k / 6)); }); }
      go(bar, [{ boxShadow: '0 0 0 0 #ffe9a000' }, { boxShadow: '0 0 0 3px #ffe9a0', offset: 0.25 }, { boxShadow: '0 0 0 0 #ffe9a000' }], { duration: T.end - T.hit, delay: T.hit });
      if (w.h1 > w.h0 && m) { const mh = charge.view.members[w.i].hpMax, hf = m.querySelector('[data-beat-quest-mem-hp] i'), hn = m.querySelector('.lf b'); go(hf, [{ width: pct(w.h0, mh), offset: 0 }, { width: pct(w.h0, mh), offset: T.hit / (T.hit + grow) }, { width: pct(w.h1, mh), offset: 1 }], { duration: T.hit + grow }); if (hn) { held.push([hn, w.h1]); hn.textContent = String(w.h0); for (let k = 1; k <= 6; k++) at(T.hit + grow * k / 6, () => { hn.textContent = String(Math.round(w.h0 + (w.h1 - w.h0) * k / 6)); }); } }
      // 体: 形のとおりの光のふち(絵は動かさない)
      if (img && !still) go(img, [{ filter: 'drop-shadow(0 0 0 #ffe9a000) brightness(1)' }, { filter: 'drop-shadow(0 0 7px #ffe08a) brightness(1.12)', offset: T.hit / T.end }, { filter: 'drop-shadow(0 0 13px #fff2c0) brightness(1.45)', offset: Math.min(0.9, (T.hit + 60) / T.end) }, { filter: 'drop-shadow(0 0 0 #ffe9a000) brightness(1)' }], { duration: T.end });
      // 字: 高さは、札のすぐ上(足もと)。どの子の顔にも掛からない。横は、ためた子は体のまん中・3体の時は自分の札のまん中(隣と重ならない)
      const tag = el.querySelector(`[data-i="${w.i}"]`); if (tag && f) { const card = m && box(m), b = charge.kind === 'idle' && card ? card : box(img || f), foot = card ? card.y : b.y + b.h, W = el.offsetWidth, tw = tag.offsetWidth, th = tag.offsetHeight; tag.style.left = `${Math.round(Math.max(6, Math.min(W - tw - 6, b.x + b.w / 2 - tw / 2)))}px`; tag.style.top = `${Math.round(foot - th - 5)}px`; go(tag, still ? [{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(14px) scale(.6)' }, { opacity: 1, transform: 'translateY(-4px) scale(1.18)', offset: 0.28 }, { opacity: 1, transform: 'none', offset: 0.45 }, { opacity: 1, transform: 'none' }], { duration: T.end - T.hit, delay: T.hit }); }
    });
    // 光と音符が集まる → 輪が広がる
    const c = cv.current, g = c && !still ? c.getContext('2d') : null;
    if (g) {
      const W = el.offsetWidth, H = el.offsetHeight, q = Math.min(1.5, window.devicePixelRatio || 1); c.width = Math.round(W * q); c.height = Math.round(H * q); const t0 = performance.now(), I = BEAT_QUEST_WAVE_INK, rnd = (i) => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); }, cl = (v) => Math.max(0, Math.min(1, v)), N = charge.who.length > 1 ? 12 : 26;
      const seats = charge.who.map((w) => { const f = figs[w.i], n = f && (f.querySelector('img,canvas') || f); return n ? box(n) : null; }), draw = () => {
        id = 0; if (dead) return; const t = performance.now() - t0; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H);
        seats.forEach((b, k) => { if (!b) return; const cx = b.x + b.w / 2, cy = b.y + b.h * 0.52, foot = b.y + b.h * 0.95, z = Math.max(0.5, Math.min(1.25, b.h / 210)), u = cl(t / T.hit), v = cl((t - T.hit) / (T.end - T.hit));
          for (let i = 0; i < 2; i++) { const p = cl((t - i * T.hit * 0.3) / (T.hit * 0.7)); if (p > 0 && p < 1) beatQuestWaveRing(g, cx, foot, b.w * (0.72 - 0.42 * p), 3 * z, i ? I.blue : I.gold, 0.8 * Math.sin(p * Math.PI), 0.28, 2 * z); }
          for (let i = 0; i < N; i++) { const s = rnd(i + k * 50) * 0.45, p = cl((u - s) / (1 - s)); if (p <= 0 || p >= 1) continue; const a = rnd(i + 300 + k) * Math.PI * 2, r = b.h * (0.42 + 0.3 * rnd(i + 80)) * (1 - p * p), X = cx + Math.cos(a + p * 1.1) * r, Y = cy + Math.sin(a + p * 1.1) * r * 0.85, o = Math.min(1, p / 0.2) * (1 - p ** 6), ink = [I.gold, I.blue, I.gold, I.violet][i % 4]; if (i % 4 === 1) { beatQuestWaveOrb(g, X, Y, 15 * z, ink, 0.5 * o); beatQuestWaveNote(g, X, Y, 8 * z, Math.sin(a) * 0.4, i % 8 === 1 ? I.warm : ink, o); } else beatQuestWaveOrb(g, X, Y, (4 + 4 * rnd(i + 9)) * z, ink, o); }
          if (v > 0 && v < 1) { const o = 1 - (1 - v) ** 2.2; beatQuestWaveOrb(g, cx, cy, b.h * 0.42 * (0.6 + 0.4 * o), I.gold, 0.5 * (1 - v) ** 1.6); beatQuestWaveRing(g, cx, foot, b.w * (0.3 + 0.62 * o), 6 * z * (1 - v), I.gold, 1 - v, 0.28, 3.4 * z); beatQuestWaveRing(g, cx, foot, b.w * (0.2 + 0.42 * o), 5 * z * (1 - v), I.blue, 0.8 * (1 - v), 0.28, 2.4 * z); for (let i = 0; i < 8; i++) { const X = cx + (rnd(i + 600) - 0.5) * b.w * 0.8, Y = foot - b.h * (0.1 + 0.75 * o * (0.5 + 0.5 * rnd(i + 640))); beatQuestWaveOrb(g, X, Y, 6 * z, i % 2 ? I.gold : I.warm, 1 - v); } }
        }); id = requestAnimationFrame(draw);
      }; id = requestAnimationFrame(draw);
    }
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') { const S = BEAT_QUEST_SE.master, se = (ms, n, db, rate) => at(ms, () => { if (!done.current) Audio_.fgPlaySeFile(beatQuestSeFile(n), { db: db + S, now: true, wanted: beatQuestSeSoon(), ...(rate ? { rate } : {}) }); }); se(0, 'rise', -6); se(T.hit, 'bit-note', -1); se(T.hit + 70, 'bit-note', -2, 1.26); se(T.hit, 'low-1', -7); }
    at(T.end, end);
    return () => { if (fix.current) fix.current(); dead = true; if (id) cancelAnimationFrame(id); timers.forEach(clearTimeout); anims.forEach((a) => { try { a.cancel(); } catch (e) { /* もう終わった動き */ } }); if (c) c.width = c.height = 1; };
  }, []);
  return <div ref={ref} className="bqc" data-beat-quest-charge={charge.kind} role="status" onClick={end}><canvas ref={cv} aria-hidden="true" />{charge.who.map((w) => <p key={w.i} data-i={w.i}>{w.h1 > w.h0 ? <b className="hp">ライフ +{w.h1 - w.h0}</b> : null}{w.g1 !== w.g0 ? <b>ガッツ +{w.g1 - w.g0}</b> : null}</p>)}</div>;
};
const BEAT_QUEST_CHARGE_CSS = `
.bqc{position:absolute;inset:0;z-index:30;touch-action:manipulation}
.bqc canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bqc p{position:absolute;margin:0;opacity:0;text-align:center;white-space:nowrap;pointer-events:none}
.bqc p b{display:block;font:900 30px/1.12 var(--bq-serif);color:#ffe27a;-webkit-text-stroke:5px #3a2208;paint-order:stroke;font-variant-numeric:tabular-nums}
.bqc p b.hp{color:#b9ffb0;-webkit-text-stroke-color:#0f3a1c}
.bqc[data-beat-quest-charge="idle"] p b{font-size:16px;-webkit-text-stroke-width:4px}
@container bqcamp (max-height:655px){.bqc[data-beat-quest-charge="rest"] p b{font-size:23px;-webkit-text-stroke-width:4px}} /* 低い画面と横は、体が小さいので字も小さく */
.bqv-camp.bqc-on .bqv-panel{opacity:.4}
.bqv-camp.bqc-on .bqp-next{visibility:hidden} /* 敵の予告は、見せている間だけ下げる */
`;
