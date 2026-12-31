// ===== モンヒロサクセス: 助手1人分のストーリーの画面(2026-11-13 開発部・設計 docs/progress/player-raise/STORY-ARC.md) =====
// ・ヒーローズファイナルの3連戦: 試合の前に「助手の相手えらび」(MsxArcPick)・試合のあとに「掛け合い」(MsxArcTalk。run.arcAfter)
// ・エンディング(MsxArcEnding): 芯の settle が付けた s.ending(bad / good / super)の話 → お祝い(1〜3回・能力は芯が足し済み)→
//   超グッドのときだけ特別演出(全身画+花吹雪+ふたりの記念写真・5〜6秒)→ 芯の endingSeen → 引退へ
// ・台詞は台本エンジン(scn.<助手>.summit.* / end.* / party.* / fx.super)。台本が無い助手は短い既定の文で進む(止まらない)
// ・保存は芯の s.ending だけ(芯の restore が直す)。run.arcPick / run.arcAfter は画面の中だけの印(保存しない・中断したらもう一度出る)
const MSX_ARC_CSS = `
/* 特別演出の待ち(2026-11-20 点検 arc-S5): 押せない間はボタンの形をやめ、理由の字と細い棒だけを出す。棒が満ちたら「次へ」のボタンに替わる */
.msx .v-ft .arc-wait{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:48px;color:#e2e8f0;font-size:14px;font-weight:900}
.msx .v-ft .arc-wait>i{display:block;width:60%;height:4px;border-radius:2px;background:linear-gradient(90deg,#f97316 0 0) no-repeat #33415599;background-size:0 100%;animation:arcWaitFill 5.5s linear forwards}
.msx .v-ft .arc-wait>span{flex:none;background:none;border-radius:0;padding:0;font-size:14px;color:#e2e8f0}
@keyframes arcWaitFill{to{background-size:100% 100%}}
@media (prefers-reduced-motion: reduce){.msx .v-ft .arc-wait>i{animation:none;background-size:50% 100%}}
.msx .r3 .arc-wrap{position:absolute;left:8px;right:8px;bottom:8px}.msx .r3 .arc-wrap .v-talk.arc-in{position:relative;left:auto;right:auto;bottom:auto}
.msx .r3 .arc-aid{position:absolute;right:-16px;bottom:calc(100% - 26px);height:min(340px,43vh);width:70%;object-fit:contain;object-position:right bottom;filter:drop-shadow(0 6px 4px #0008)}
.msx.land .r3 .arc-wrap{inset:0;pointer-events:none}.msx.land .r3 .arc-aid{bottom:0;right:-4%;height:80%;width:52%}
.msx .r3 .arc-foe{position:absolute;right:8px;top:40px;width:44%;background:#1e1a36ee;border:2px solid #f472b6;border-radius:14px;padding:6px 8px;text-align:center;box-shadow:0 0 16px #f472b666}
.msx .r3 .arc-foe img{height:64px;width:64px;object-fit:contain;display:block;margin:0 auto}
/* 相手の名前は「…」で切らず2行まで出す。組み合わせの理由は見出しと分けて1行に収める(2026-11-20 点検 arc-P2) */
.msx .r3 .arc-foe b{display:block;font-size:13px;line-height:1.25;word-break:keep-all;overflow-wrap:anywhere}
.msx .r3 .arc-foe small{display:block;font-size:10px;color:#fbcfe8;font-weight:800}
.msx .r3 .arc-foe .why{margin-top:3px;font-size:10.5px;color:#fde047;font-weight:900;white-space:nowrap;line-height:1.3}
.msx .r3 .arc-foe .why small{display:block;font-size:10px;color:#e2e8f0;font-weight:800}
.msx .r3 .arc-party{position:absolute;left:0;right:0;top:20%;text-align:center}
.msx .r3 .arc-party b{display:inline-block;background:linear-gradient(90deg,#f472b6,#fb923c);border-radius:99px;padding:6px 18px;font-size:20px;font-weight:900;color:#fff;box-shadow:0 0 20px #fb923c99}
.msx .r3 .arc-party small{display:block;margin-top:6px;font-size:12px;font-weight:900;color:#fde047;text-shadow:0 1px 0 #000}
.msx .r3 .arc-petal{position:absolute;top:-12%;font-size:20px;animation:arcFall linear infinite;pointer-events:none}
@keyframes arcFall{0%{transform:translateY(0) rotate(0)}100%{transform:translateY(130vh) rotate(540deg)}}
.msx .r3 .arc-photo{position:absolute;left:50%;top:6%;width:72%;transform:translateX(-50%) rotate(-3deg);background:#fff;padding:8px 8px 26px;border-radius:4px;box-shadow:0 10px 30px #000a;animation:arcPhoto 1.2s ease-out both}
.msx .r3 .arc-photo .pic{position:relative;height:170px;overflow:hidden;background:linear-gradient(#fde68a,#f9a8d4)}
.msx .r3 .arc-photo .pic img{position:absolute;bottom:0;object-fit:contain}
.msx .r3 .arc-photo .cap{position:absolute;left:0;right:0;bottom:5px;text-align:center;color:#be185d;font-size:12px;font-weight:900}
@keyframes arcPhoto{0%{opacity:0;transform:translateX(-50%) scale(1.4) rotate(6deg)}60%{opacity:1}100%{opacity:1;transform:translateX(-50%) scale(1) rotate(-3deg)}}
.msx .r3 .arc-flash{position:absolute;inset:0;background:#fff;animation:arcFlash .9s ease-out both;pointer-events:none}
@keyframes arcFlash{0%{opacity:.95}100%{opacity:0}}
.msx .r3 .arc-end{position:absolute;left:0;right:0;top:5%;text-align:center;font-size:30px;font-weight:900;letter-spacing:.08em;color:#fde047;-webkit-text-stroke:1.5px #9a3412;text-shadow:0 3px 0 #9a3412,0 0 22px #fb923c;paint-order:stroke fill}
.msx .r3 .arc-end.bad{color:#bfdbfe;-webkit-text-stroke:1.5px #1e3a8a;text-shadow:0 3px 0 #1e3a8a,0 0 18px #60a5fa;paint-order:stroke fill}
.msx .r3 .arc-end small{display:block;font-size:12px;letter-spacing:0;-webkit-text-stroke:0;color:#fff;text-shadow:0 1px 0 #000;margin-top:4px}
.msx .arc-out{display:none}
.msx.land .v-body>.v-talk.arc-out{display:block;position:relative;left:auto;right:auto;bottom:auto;margin-top:16px;grid-column:2}
.msx.land .v-scene .v-talk.arc-in{display:none}
`;
const MSX_ARC_END = Object.freeze({
  bad: { name: 'くやしさも、いっしょに', sub: 'ヒーローズファイナル出場', /* 見出しを「バッドエンディング」にしない(r1115-202 L7) */ bg: '' },
  good: { name: 'グッドエンディング', sub: 'ヒーローズファイナル優勝', bg: 'images/success/venues/summit.webp' },
  super: { name: '超グッドエンディング', sub: '最高のチーム', bg: 'images/success/venues/summit.webp' },
});
const MSX_ARC_PARTY = Object.freeze({ bad: ['おつかれさま会'], good: ['祝勝会', '町のパレード', '助手からの手紙'], super: ['町じゅうのお祝い', 'ヒーローの取材', '3人の打ち上げ'] });
const MSX_ARC_PICK_WHY = Object.freeze({ pop: '人気が1番の相手', rival: 'この育成のライバル', strong: '1番強い常連', champ: '王者', reg: '常連' });

// 台本の行(地の文と助手)。無ければ []
const msxArcLines = (scene, ctx, bondLv, extra) => {
  const se = msxSuc && msxSuc.script;
  try { const e = se && typeof se.event === 'function' ? se.event(scene, { ...ctx, bond: bondLv, ...(extra || {}) }) : null; return e && Array.isArray(e.lines) ? e.lines.concat(Array.isArray(e.after) ? e.after : []) : []; } catch (e) { return []; }
};
// 助手のひと続きの話の表。育成 s の版で決まる(あつ・きき・新しい3人は β4 で始めた育成だけ)
const msxArcFor = (SUC, s) => (SUC && s ? (typeof SUC.arcOf === 'function' ? SUC.arcOf(s) : (SUC.ARC && SUC.ARC[s.aid]) || null) : null);
const msxArcHas = (SUC, s) => Boolean(msxArcFor(SUC, s));
const msxArcFullBody = (aid, ex) => { const w = msxWho(aid); const f = w && typeof assistantFullBodyImage === 'function' ? (typeof msxWearPick === 'function' ? msxWearPick(aid, ex, (e) => assistantFullBodyImage(w, e)) : assistantFullBodyImage(w, ex)) : null; return f || msxBody(aid, ex); };
// エンディングの曲の場面(data/success-sounds.js)。エンディングが付いていなければ null(曲を替えない)
const msxArcEndingScene = (s) => (s && s.ending && !s.ending.seen ? (s.ending.kind === 'bad' ? 'endingBad' : 'ending') : null);
// 試合のあとの掛け合い(ヒーローズファイナルのときだけ)。MsxR3Battle が settle のときに run.arcAfter へ入れる
const msxArcAfterOf = (SUC, s, b, won, foe) => (b && b.kind === 'summit' && msxArcHas(SUC, s)
  ? { round: b.round, won: !!won, foe: foe ? (foe.name || msxMonName(foe.species)) : '', species: foe ? foe.species : null, turn: s.turn, ...(foe && foe.pick ? { pick: foe.pick } : {}) } : null);
// ライバルの回(準決勝)なのに、この育成でライバルに会っていない(芯が強い常連へ替えた pick 'strong')ときは、ライバル前提でない台詞(r2x)を使う。無ければ元の場面(r1115-202)
const msxArcScene = (SUC, s, round, pick, part, ctx, bondLv, extra) => {
  const base = `scn.${s.aid}.summit.r${round + 1}`;
  const arc = msxArcFor(SUC, s);
  const wasRival = !!(arc && Array.isArray(arc.summit) && arc.summit[round] === 'rival');
  if (wasRival && pick === 'strong') { const l = msxArcLines(`${base}x.${part}`, ctx, bondLv, extra); if (l.length) return l; }
  return msxArcLines(`${base}.${part}`, ctx, bondLv, extra);
};

// 会話の1画面(行を3つずつめくる)。lines が空なら fallback を1行だけ出す
function MsxArcTalk({ run, v, ev, onPause, aid, lines, fallback, head, bg, ex = 'happy', dark = false, top = null, onDone, doneText = '次へ ▶', mon = true }) {
  const [page, setPage] = useState(0);
  const all = lines && lines.length ? lines : [{ who: aid, t: fallback || '……' }];
  const per = 3; const pages = Math.max(1, Math.ceil(all.length / per));
  const shown = all.slice(page * per, page * per + per);
  const lastFace = (shown.slice().reverse().find((l) => l.who === aid) || {}).e || ex;
  const who = (l) => (l.who === 'narr' ? null : l.who === 'mon' ? run.nick : msxAidName(l.who));
  const next = () => (page + 1 < pages ? setPage(page + 1) : onDone());
  const s = run.s;
  return (
    <MsxR3Frame run={run} back="" onBack={onPause} right="" body={(<>
      <style>{MSX_ARC_CSS}</style>
      {/* U-9: お話・エンディングの場面は数字の帯を出さない(参考 v4 128〜154秒) */}
      <div className={`v-scene ${dark ? 'dk' : ''}`} style={{ flex: '1 1 0', minHeight: 300 }} data-msx-arc-talk>
        <img className="bg" src={bg || msxSceneBg(s.turn).bg} alt=""/><div className="sh"/>
        {mon ? <><div className="gr" style={{ left: '30%', bottom: 'calc(34% - 5px)' }}/><MsxMonArt run={run} className="mon" style={{ left: '30%', bottom: '34%', height: '24%' }} live/></> : null}
        {top}
        {head ? <MsxEvHead kind="story" title={head}/> : null}
        {/* 助手は文の窓のすぐ後ろに立つ(窓の高さが変わっても、隠れず・下の切れ目も見えない) */}
        <div className="arc-wrap"><img className="arc-aid" src={msxBody(aid, lastFace)} alt=""/>
          <div className="v-talk arc-in">{shown.map((l, i) => <div key={`${page}-${i}`}>{who(l) ? <span className="who">{who(l)}</span> : null}{who(l) ? `「${l.t}」` : l.t}</div>)}</div></div>
      </div>
      {/* U-2: 横では絵が左の列に入るので、文の箱を右の列にも出す(縦では出さない) */}
      <div className="v-talk arc-out">{shown.map((l, i) => <div key={`o-${page}-${i}`}>{who(l) ? <span className="who">{who(l)}</span> : null}{who(l) ? `「${l.t}」` : l.t}</div>)}</div>
    </>)} foot={<div className="v-ft"><button type="button" className="go" onClick={next} data-msx-arc-next>{page + 1 < pages ? '次へ ▶' : doneText}</button></div>}/>
  );
}

// ヒーローズファイナル: 試合の前に、貼り出された組み合わせを助手と見る(相手は決まっていて、優勝候補などが勝ち上がってくる。2026-11-15 社長「トーナメントなんだからこっちが決めるのおかしくない？」)
function MsxArcPick({ run, v, ev, onPause, ctx, bondLv, opp, round, onDone }) {
  const s = run.s; const foe = opp ? (opp.name || msxMonName(opp.species)) : '';
  const lines = msxArcScene(msxSuc.SUC, s, round, opp && opp.pick, 'pick', ctx, bondLv, { rival: foe, owner: opp && opp.breeder ? opp.breeder : '' });
  const SUM = msxSuc.SUC.SUMMIT || [];
  const top = opp ? (
    <div className="arc-foe" data-msx-arc-foe>
      <MsxMonFace species={opp.species} colors={opp.colors} style={{ height: 64, width: 64, margin: '0 auto' }}/><b>{foe}</b><small>{opp.breeder ? `育て手 ${msxBreederLabel(opp.breeder, opp.rivalKind)}` : msxMonName(opp.species)}</small>
      <div className="why"><small>対戦するのは</small>{MSX_ARC_PICK_WHY[opp.pick] || '相手'}</div>
    </div>) : null;
  return <MsxArcTalk run={run} v={v} ev={ev} onPause={onPause} aid={s.aid} lines={lines} head={`${(SUM[round] || {}).name || 'ヒーローズファイナル'}の組み合わせ`}
    bg="images/success/venues/summit.webp" top={top} fallback={`${foe}と戦うよ。いってらっしゃい！`} doneText="試合へ ▶" onDone={onDone}/>;
}

// ヒーローズファイナル: 試合のあとの掛け合い
function MsxArcAfter({ run, v, ev, onPause, ctx, bondLv, after, onDone }) {
  const s = run.s;
  const lines = msxArcScene(msxSuc.SUC, s, after.round, after.pick, after.won ? 'win' : 'lose', ctx, bondLv, { rival: after.foe });
  useSuccessSceneAfterOnce(msxArcEndingScene(s), { season: msxCalendar(s.turn).season }); // 最後の試合のあとならエンディングの曲へ(r1115-091)
  return <MsxArcTalk run={run} v={v} ev={ev} onPause={onPause} aid={s.aid} lines={lines} head={after.won ? '試合のあとで' : 'くやしい夜'} dark={!after.won}
    bg={after.won ? 'images/success/venues/summit.webp' : msxHomeBg('evening', s.turn)} fallback={after.won ? '勝ったね！' : 'おつかれさま…'} onDone={onDone}/>;
}

// 特別演出(超グッド): 全身画+花吹雪+ふたりの記念写真。5〜6秒たってから「つぎへ」が出る
function MsxArcSpecial({ run, v, ev, onPause, ctx, bondLv, onDone }) {
  const s = run.s;
  const [ready, setReady] = useState(false);
  useEffect(() => { const t = setTimeout(() => setReady(true), 5500); return () => clearTimeout(t); }, []);
  const lines = msxArcLines(`scn.${s.aid}.fx.super`, ctx, bondLv);
  const [page, setPage] = useState(0);
  const per = 2; const pages = Math.max(1, Math.ceil(lines.length / per));
  const shown = lines.slice(page * per, page * per + per);
  const petals = useMemo(() => Array.from({ length: 16 }, (_, i) => ({ left: `${(i * 37) % 100}%`, dur: `${4 + (i % 5)}s`, delay: `${(i % 7) * 0.45}s`, ch: i % 3 === 0 ? '🌸' : i % 3 === 1 ? '💖' : '✨' })), []);
  const title = (msxArcFor(msxSuc.SUC, s) || {}).title || '最高のチーム';
  const who = (l) => (l.who === 'narr' ? null : msxAidName(l.who));
  const next = () => (page + 1 < pages ? setPage(page + 1) : onDone());
  return (
    <MsxR3Frame run={run} back="" onBack={onPause} right="" body={(<>
      <style>{MSX_ARC_CSS}</style>
      <div className="v-scene" style={{ flex: '1 1 0', minHeight: 420 }} data-msx-arc-special>
        <img className="bg" src={msxHomeBg('evening', s.turn)} alt=""/><div className="sh"/><div className="v-burst"/>
        {petals.map((p, i) => <span key={i} className="arc-petal" style={{ left: p.left, animationDuration: p.dur, animationDelay: p.delay }}>{p.ch}</span>)}
        <div className="arc-photo">
          <div className="pic">
            <img src={msxHomeBg('day', s.turn)} alt="" style={{ inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 60%' }}/>
            <img src={msxArcFullBody(s.aid, 'excited')} alt="" style={{ right: '4%', bottom: '3%', height: '92%', width: '54%' }}/>
            <MsxMonArt run={run} className="mon" noPeak style={{ left: '33%', bottom: '4%', height: '66%' }}/>
          </div>
          <div className="cap">{title}</div>
        </div>
        <div className="arc-flash"/>
        <div className="v-talk arc-in">{shown.map((l, i) => <div key={`${page}-${i}`}>{who(l) ? <span className="who">{who(l)}</span> : null}{who(l) ? `「${l.t}」` : l.t}</div>)}</div>
      </div>
      {/* U-2: 横では絵が左の列に入るので、文の箱を右の列にも出す(縦では出さない) */}
      <div className="v-talk arc-out">{shown.map((l, i) => <div key={`o-${page}-${i}`}>{who(l) ? <span className="who">{who(l)}</span> : null}{who(l) ? `「${l.t}」` : l.t}</div>)}</div>
    </>)} foot={<div className="v-ft">{ready || page > 0 ? <button type="button" className="go" onClick={next} data-msx-arc-next>{page + 1 < pages ? '次へ ▶' : '引退へ ▶'}</button> : <div className="arc-wait" role="status" data-msx-arc-wait><span>📸 記念写真を撮っているよ… 少し待ってね</span><i aria-hidden="true"/></div>}</div>}/>
  );
}

// エンディング → お祝い → (超グッドなら)特別演出 → 見た印 → 引退
function MsxArcEnding({ run, setRun, v, ev, onPause, ctx, bondLv }) {
  const { SUC } = msxSuc;
  const s = run.s; const end = s.ending; const kind = end.kind;
  const [step, setStep] = useState(0); // 0 = エンディング / 1〜n = お祝い / n+1 = 特別演出
  useSuccessSceneAfterOnce(msxArcEndingScene(s), { season: msxCalendar(s.turn).season }); // ジングルのあと、お祝いの曲を引退まで流す(r1115-091)
  const parties = Array.isArray(end.parties) ? end.parties : [];
  const finish = () => { const r = typeof SUC.endingSeen === 'function' ? SUC.endingSeen(s) : { state: { ...s, ending: { ...end, seen: true } } }; setRun({ ...run, s: r.state, arcAfter: undefined }); };
  const goNext = () => { if (step < parties.length) setStep(step + 1); else if (kind === 'super' && step === parties.length) setStep(step + 1); else finish(); };
  const E = MSX_ARC_END[kind] || MSX_ARC_END.good;
  if (step === 0) {
    const lines = msxArcLines(`scn.${s.aid}.end.${kind}`, ctx, bondLv);
    const top = <div className={`arc-end ${kind === 'bad' ? 'bad' : ''}`} data-msx-arc-end={kind}>{E.name}<small>{msxAidName(s.aid)}編・{E.sub}</small></div>;
    return <MsxArcTalk run={run} v={v} ev={ev} onPause={onPause} aid={s.aid} lines={lines} bg={E.bg || msxHomeBg('evening', s.turn)} dark={kind === 'bad'} top={top} fallback="ここまで、ほんとにおつかれさま！" doneText={parties.length ? '🎉 お祝いへ ▶' : '引退へ ▶'} onDone={goNext}/>;
  }
  if (step <= parties.length) {
    const i = step - 1; const n = parties[i];
    const lines = msxArcLines(`scn.${s.aid}.party.${kind}${i + 1}`, ctx, bondLv);
    const top = <div className="arc-party" data-msx-arc-party={`${kind}${i + 1}`}><b>🎉 {(MSX_ARC_PARTY[kind] || [])[i] || 'お祝い'}</b><small>全能力 +{n}</small></div>;
    return <MsxArcTalk key={`p${step}`} run={run} v={v} ev={ev} onPause={onPause} aid={s.aid} lines={lines} bg={msxHomeBg('evening', s.turn)} top={top}
      fallback="おめでとう！" doneText={step < parties.length ? '🎉 次のお祝い ▶' : kind === 'super' ? '📸 さいごに ▶' : '引退へ ▶'} onDone={goNext}/>;
  }
  return <MsxArcSpecial run={run} v={v} ev={ev} onPause={onPause} ctx={ctx} bondLv={bondLv} onDone={finish}/>;
}
