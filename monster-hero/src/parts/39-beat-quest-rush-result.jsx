// ── ビートクエスト: ビートラッシュの結果の画面(社長 12/24・r1223-391・403・406・407) ──
// 倒した敵の山の後ろに隊が立ち、下に経験値と落ちた物。中身は BEAT_QUEST_RUSH_LAST.v(39-beat-quest-rush-ui.jsx)から読むだけで、ここでは何も書かない。
const BEAT_QUEST_RUSH_RESULT_CSS = `
.bqrr{position:absolute;inset:0;display:flex;flex-direction:column;background:#30291e url(images/ui/beat-quest-battle/battle-command-desk.png) center/cover;color:#ffefd7;font-size:13px;font-weight:700;line-height:1.3}
.bqrr-sc{position:relative;flex:1 1 0;min-height:190px;overflow:hidden;background:#17120c center 70%/cover;container-type:size;--u:min(29cqw,31cqh)}.bqrr-sc>div{position:absolute;left:50%;width:calc(var(--u)*var(--s));height:calc(var(--u)*var(--s));margin-left:calc(var(--u)*(var(--x) - var(--s)/2));bottom:calc(var(--u)*var(--y))}.bqrr-sc>div>*{width:100%;height:100%;object-fit:contain}
.bqrr-t{position:absolute;left:0;top:calc(10px + var(--mh-sa-top,0px));padding:5px 18px 7px calc(12px + var(--mh-sa-left,0px));background:#1f1a12ee;border-right:4px solid #d9b25c;max-width:70%}.bqrr-t small{display:block;font-size:11px;color:#ebd6b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqrr-t b{font-size:44px;font-weight:900;line-height:1;color:#fff6dc;font-variant-numeric:tabular-nums}.bqrr-t span{margin-left:4px;font-size:20px;font-weight:900}
.bqrr-t em{display:block;width:auto!important;height:auto!important;margin-top:4px;color:#fde047;font-size:13px;font-weight:900;font-style:normal;white-space:nowrap}
.bqrr-sc>.bqrr-turn{right:calc(8px + var(--mh-sa-right,0px));top:calc(8px + var(--mh-sa-top,0px))}.bqrr-sc>.bqrr-turn>*{width:auto;height:auto}.bqrr.wide .bqrr-sc>.bqrr-turn{right:8px}
.bqrr-new{position:absolute;right:10px;top:calc(64px + var(--mh-sa-top,0px));transform:rotate(6deg);padding:3px 9px;background:#c23b22;border:3px solid #fff0d0;color:#fff;font-size:16px;font-weight:900}
.bqrr-ex{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 12px;padding:7px 12px;background:#e9d7b0 url(images/ui/beat-quest-battle/battle-party-cloth.png) center/cover;color:#302215}.bqrr-ex>div{display:grid;grid-template-columns:38px minmax(0,1fr);column-gap:6px;row-gap:2px;align-items:center}.bqrr-ex .f{width:38px;height:38px;object-fit:cover;grid-row:span 3;border:1px solid #826441}
.bqrr-ex b{font-size:13px;font-weight:900;white-space:nowrap}.bqrr-ex em{margin-left:3px;padding:0 5px;background:#c23b22;border:1px solid #fff0d0;color:#fff;font-style:normal;visibility:hidden}.bqrr-ex .up em{visibility:visible}.bqrr-ex i{position:relative;height:8px;background:#201a13;border:1px solid #826441;overflow:hidden}.bqrr-ex i u{position:absolute;inset:0;transform-origin:0 50%;background:#ff5a36}.bqrr-ex i u+u{background:#d9a52c}.bqrr-ex small{font-size:11px;white-space:nowrap}.bqrr-ex small b{font-size:16px;line-height:1}.bqrr-ex p{grid-column:1/-1;margin:0;padding-top:4px;border-top:1px solid #b9935f;font-size:11px;color:#8c1f14}
.bqrr-low{display:contents}.bqrr-dr{flex:0 1 auto;min-height:0;max-height:252px;overflow-y:auto;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));align-content:start;gap:6px;padding:10px 12px 0}
.bqrr-d{grid-column:span 2;display:grid;grid-template-columns:38px minmax(0,1fr);column-gap:4px;align-items:center;padding:4px;background:#201a13d0;border-bottom:3px solid var(--fr,#cfc7b6);font-size:11px;white-space:nowrap}.bqrr-d>:is(img,svg){width:38px;height:38px;object-fit:contain}.bqrr-d u{display:block;text-decoration:none;font-size:16px;font-weight:900;line-height:1.1;color:#fff6dc}
.bqrr-d.w{grid-column:span 3;grid-template-columns:64px minmax(0,1fr)}.bqrr-d.w>img{width:62px;height:62px}.bqrr-d.w b{display:block;font-size:13px;font-weight:900;line-height:1.25;white-space:normal;word-break:auto-phrase}.bqrr-d.w small{font-size:11px;white-space:normal;color:var(--fr)}.bqrr-d.c{grid-column:span 4;--fr:#7bd88f;grid-template-columns:38px auto minmax(0,1fr)}.bqrr-d.c small{padding-right:4px;color:#ebd6b8;font-size:11px;text-align:right}.bqrr-msg{grid-column:1/-1;margin:0;padding:14px 8px;background:#201a13d0;text-align:center}
.bqrr .bqrr-ft{flex:none;display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:8px;padding:12px 12px calc(14px + var(--mh-sa-bottom,0px))}.bqrr-ft.mhqg{height:auto;background:none;isolation:auto}.bqrr-ft .mhg-plate{min-width:0;min-height:50px;padding:0 2px;font-size:13px;white-space:nowrap}.bqrr-ft .mhg-plate:not(.thin){font-size:16px}
.bqrr-wait{position:absolute;inset:0;z-index:9;display:grid;place-items:center;background:inherit}.bqrr-wait p{margin:0;opacity:0;animation:bqrrWait .2s .5s forwards}@keyframes bqrrWait{to{opacity:1}}
@media(max-width:340px){.bqrr-t b{font-size:34px}.bqrr-ex{gap:4px 6px;padding:6px 8px}.bqrr-ex>div{grid-template-columns:30px minmax(0,1fr);column-gap:3px}.bqrr-ex .f{width:30px;height:30px}.bqrr-ex small{font-size:10px}.bqrr-ex small b{font-size:13px}.bqrr-ex em{padding:0 2px}.bqrr-dr{padding:8px 8px 0;gap:4px}.bqrr-d{grid-template-columns:30px minmax(0,1fr);column-gap:2px;padding:3px;font-size:10px}.bqrr-d>:is(img,svg){width:30px;height:30px}.bqrr-d.w{grid-template-columns:46px minmax(0,1fr)}.bqrr-d.w>img{width:44px;height:44px}.bqrr-d.c{grid-template-columns:30px auto minmax(0,1fr)}.bqrr .bqrr-ft{padding:8px 8px calc(12px + var(--mh-sa-bottom,0px))}.bqrr-ft .mhg-plate.thin{font-size:12px;letter-spacing:-.3px}}
.bqrr.wide{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}.bqrr.wide .bqrr-low{display:flex;flex-direction:column;min-width:0;min-height:0;padding-right:var(--mh-sa-right,0px)}.bqrr.wide .bqrr-dr{flex:1 1 0;max-height:none;align-content:safe center}
.bqrr-d.tr{grid-column:1/-1;grid-template-columns:28px minmax(0,1fr);column-gap:8px;padding:2px 8px;font-size:13px}.bqrr-d.tr>img{width:28px;height:28px}.bqrr-d.tr>span{display:flex;align-items:center;gap:8px}.bqrr-dr:has(>.tr){max-height:290px}
/* 低い横(568x320 など): 名前と経験値の字が隣にかからないよう、落ちた物は2つずつ、顔は小さく */
@media(max-height:340px){.bqrr.wide .bqrr-d:not(.tr){grid-column:span 3;grid-template-columns:30px minmax(0,1fr)}.bqrr.wide .bqrr-d:not(.tr)>:is(img,svg){width:30px;height:30px}.bqrr.wide .bqrr-d.c small{display:none}.bqrr.wide .bqrr-dr{padding:6px 8px 0;gap:4px}.bqrr.wide .bqrr-ex{padding:6px;gap:4px}.bqrr.wide .bqrr-ex>div{grid-template-columns:28px minmax(0,1fr);column-gap:3px}.bqrr.wide .bqrr-ex .f{width:28px;height:28px}.bqrr.wide .bqrr-ex small{font-size:10px;letter-spacing:-.3px}.bqrr.wide .bqrr-ex small b{font-size:12px}.bqrr.wide .bqrr-ex em{margin:0;padding:0 1px;font-size:10px;letter-spacing:-.4px}.bqrr.wide .bqrr-ft{gap:4px;padding-inline:6px}.bqrr.wide .bqrr-ft .mhg-plate{padding-inline:2px;font-size:12px;letter-spacing:-.4px}.bqrr.wide .bqrr-ft .mhg-plate:last-child{font-size:14px}}`;
// 山の置き場所: 下の段から [横, 高さ, 傾き]。ボスは真ん中の上。隊は山の後ろに立つ(だれも踏まない)
const BEAT_QUEST_RUSH_PILE = Object.freeze([[0, -0.1, -20], [-0.86, -0.1, 70], [0.84, -0.1, 28], [-1.62, -0.1, -78], [1.6, -0.1, 80], [-1.12, 0.46, -50], [1.12, 0.46, 62]]);
const BEAT_QUEST_RUSH_STAND = Object.freeze([[0, 1.12, 1.15], [-0.98, 0.88, 1], [0.98, 0.88, 1]]);
const beatQuestRushPile = (last) => {
  const list = last.run.kills.map((k, i) => (k === 'boss' ? null : last.looks[i % Math.max(1, last.looks.length)])).filter(Boolean), slots = BEAT_QUEST_RUSH_PILE;
  return { foes: list.slice(-slots.length).map((sp, i) => ({ sp, at: slots[i] })), boss: last.run.kills.includes('boss') };
};
// 1体の経験値。前の分(金)から、もらった分(赤)が伸びる。いっぱいになったら Lv が上がり、0 から伸び直す
const BeatQuestRushExp = ({ m, exp, go = true }) => {
  const from = beatQuestLevelOf(m.exp), to = beatQuestLevelOf(m.exp + exp), [s, setS] = React.useState({ lv: from.lv, gold: from.into / from.need, red: from.into / from.need, up: false });
  React.useEffect(() => {
    if (!go) return undefined; // 絵がそろって画面が見えてから伸びる
    const end = { lv: to.lv, gold: to.lv > from.lv ? 0 : from.into / from.need, red: to.into / to.need, up: to.lv > from.lv };
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches) { setS(end); return undefined; }
    const ts = []; if (end.up) { ts.push(setTimeout(() => setS((x) => ({ ...x, red: 1 })), 300), setTimeout(() => setS({ ...end, red: 0 }), 900), setTimeout(() => setS(end), 960)); } else ts.push(setTimeout(() => setS(end), 300));
    return () => ts.forEach(clearTimeout);
  }, [m.exp, exp, go]);
  const bar = (v) => ({ transform: `scaleX(${Math.max(0, Math.min(1, v))})` });
  return (<div className={s.up ? 'up' : ''} data-bqrr-exp={exp}><span className="f" style={{ overflow: 'hidden' }}><BeatQuestFace m={m} size={38} /></span><b>Lv.{s.lv}<em>UP</em></b><i><u style={{ ...bar(s.red), transition: s.up && s.red === 0 ? 'none' : 'transform .55s ease-out' }} /><u style={bar(s.gold)} /></i><small>経験値 <b>+{exp.toLocaleString()}</b></small></div>);
};
// 結果の絵がそろうまで待つ(染めた相棒は焼けるまで空の枠になる)。受け取りが終わってから見る。読めない絵があっても3秒で開く
const BEAT_QUEST_RUSH_WAIT = 3000;
const useBeatQuestRushReady = (box, saving, bg) => {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    if (ready || saving) return undefined;
    const back = new Image(); back.src = bg; const from = Date.now();
    const look = () => { const all = box.current ? [...box.current.querySelectorAll('img')] : []; if (Date.now() - from > BEAT_QUEST_RUSH_WAIT || (all.length && [back, ...all].every((x) => x.complete && x.getAttribute('src') !== BEAT_QUEST_BLANK_IMG))) setReady(true); };
    const t = setInterval(look, 60); return () => clearInterval(t);
  }, [ready, saving, bg]);
  return ready;
};
const BeatQuestRushResult = ({ last, onAgain, onPick, onBack }) => {
  const wide = useBeatQuestWide(), [, tick] = React.useState(0);
  React.useEffect(() => { last.on = () => tick((n) => n + 1); return () => { last.on = null; }; }, [last]);
  React.useEffect(() => BEAT_QUEST_STORE.subscribe(() => tick((n) => n + 1)), []); const bst = BEAT_QUEST_STORE.get(), blind = !bst.farmOk; // 周回の記録が読めない間は、次を始められない(beatQuestRushBegin・beatQuestRushConfig と同じ条件)
  const g = last.got, pile = beatQuestRushPile(last), fade = g && Number.isFinite(g.fade) ? g.fade : 1, busy = last.state === 'saving', box = React.useRef(null), ready0 = useBeatQuestRushReady(box, busy, last.bg);
  // Lv が上がった時は、結果より先に専用の場面(39-beat-quest-lvup.jsx)。last.team は、もらう前の経験値
  const [lv, setLv] = React.useState({ step: 'wait', rows: [] }); React.useEffect(() => { if (busy || lv.step !== 'wait') return; const id = `rush|${last.run && last.run.seed}`, rows = g && g.exp > 0 && BEAT_QUEST_LVUP_SEEN.id !== id ? beatQuestLvupRows(BEAT_QUEST_STORE.get(), last.team.slice(0, 3).map((m) => [m, { ...m, exp: m.exp + g.exp }])) : []; BEAT_QUEST_LVUP_SEEN.id = id; setLv({ step: rows.length ? 'on' : 'off', rows }); }, [busy, g, lv.step]); const ready = ready0 && (lv.step === 'off' || lv.step === 'out');
  const at = ([x, y, s = 1.02]) => ({ '--x': x, '--y': y, '--s': s }), mats = g ? Object.entries(g.mats || {}).filter(([k, n]) => n > 0 && BEAT_QUEST_MAT_ART[k]) : [];
  return (<div ref={box} data-mh-screen data-beat-quest data-bqrr={ready ? 'ready' : 'wait'} className={`mhbq bqrr${wide ? ' wide' : ''}`}><BeatQuestGearStyle /><style>{BEAT_QUEST_CSS + BQF_CSS + BEAT_QUEST_RUSH_RESULT_CSS}</style>
    {lv.step === 'on' || lv.step === 'out' ? <BeatQuestLevelUp rows={lv.rows} bg={{ '--bq-ch2-battle-bg': `url("${last.bg}")` }} onOut={() => setLv((x) => ({ ...x, step: 'out' }))} onDone={() => setLv((x) => ({ ...x, step: 'off' }))} /> : null}
    {ready ? null : <div className="bqrr-wait" role="status"><p>受け取っています…</p></div>}
    <div className="bqrr-sc" style={{ backgroundImage: `url("${last.bg}")` }}>
      {last.team.slice(0, 3).map((m, i) => <div key={`t${i}`} style={at(BEAT_QUEST_RUSH_STAND[i])}><BeatQuestSceneArt m={m} /></div>)}
      {pile.boss ? <div style={at([0, 0.12, 1.7])}><img src={beatQuestMonImg(last.bossLook)} alt="" draggable={false} style={{ transform: 'rotate(82deg)' }} /></div> : null}
      {pile.foes.map(({ sp, at: p }, i) => <div key={`f${i}`} style={at(p.slice(0, 2))}><img src={beatQuestMonImg(sp)} alt="" draggable={false} style={{ transform: `rotate(${p[2]}deg)` }} /></div>)}
      <div className="bqrr-t" style={{ width: 'auto', height: 'auto', bottom: 'auto', left: 0, marginLeft: 0 }}><small>第{last.run.no}話・{last.song.displayName}・{last.difficulty.id}</small><b style={{ width: 'auto' }}>{last.run.kills.length}</b><span>体 撃破</span>{beatQuestRushDiffMul(last.run.diff) !== 1 ? <em data-bqrr-mul>{beatQuestRushMulText(last.run.diff)}</em> : null}</div>
      <div className="bqrr-turn" style={{ width: 'auto', height: 'auto', bottom: 'auto', left: 'auto' }}>{beatQuestTurnButton()}</div>
      {g && g.best ? <div className="bqrr-new" style={{ width: 'auto', height: 'auto', bottom: 'auto', left: 'auto' }}>最高記録</div> : null}
    </div>
    <div className="bqrr-low">
      {g && g.exp > 0 ? <div className="bqrr-ex">{last.team.slice(0, 3).map((m, i) => <BeatQuestRushExp key={i} m={m} exp={g.exp} go={ready} />)}{fade < 1 ? <p>隊のLvが、この話より高いので 経験値 −{Math.round((1 - fade) * 100)}%</p> : null}</div> : null}
      <div className="bqrr-dr">
        {busy ? <p className="bqrr-msg">受け取っています…</p> : blind ? <BeatQuestFarmBad st={bst} next={last.state !== 'failed' ? '' : bst.farmWhy === 'broken' ? '今回の分は受け取れません' : '「受け取り直す」を押してください'} /> : last.state === 'failed' ? <p className="bqrr-msg">保存できませんでした。<br />もう一度受け取ってください</p> : null}
        {last.trip > 0 ? <div className="bqrr-d tr" data-beat-quest-trip={last.trip}><img src={BEAT_QUEST_TRIP_ART} alt="" draggable={false} /><span>遠征<u>{last.trip}周ぶん</u></span></div> : null}
        {g ? <>{(g.got || []).map((w) => <div key={w.uid} className={`bqrr-d w bqf-${w.rarity}`}><img src={beatQuestLootArt(w)} alt="" draggable={false} /><span><b>{beatQuestLootName(w)}</b><small>{beatQuestLootFate(w) ? '' : `${beatQuestLootKind(w)}・`}{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}{beatQuestLootFate(w)}</small></span></div>)}
          {mats.map(([k, n]) => <div key={k} className="bqrr-d"><img src={BEAT_QUEST_MAT_ART[k]} alt="" draggable={false} /><span>{BEAT_QUEST_RUSH_MAT_NAMES[k] || '素材'}<u>×{n}</u></span></div>)}
          {g.shard > 0 ? <div className="bqrr-d"><img src={BEAT_QUEST_MAT_ART.shard} alt="" draggable={false} /><span>かけら<u>×{g.shard}</u></span></div> : null}
          {g.ticket > 0 ? <div className="bqrr-d"><img src={BEAT_QUEST_MAT_ART.ticket} alt="" draggable={false} /><span>修行チケット<u>×{g.ticket}</u></span></div> : null}
          {g.common > 0 ? <div className="bqrr-d c"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="#2f7a4a" stroke="#d9f5c8" strokeWidth="3" /><path d="M24 11l4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z" fill="#fff3b0" /></svg><span>共通経験値<u>+{g.common.toLocaleString()}</u></span><small>好きな1体に使える</small></div> : null}
          {!last.run.kills.length ? <p className="bqrr-msg">1体も倒せませんでした。<br />やさしい難易度から試してみましょう</p> : null}</> : null}
      </div>
      <div className="bqrr-ft mhqg"><PlateButton thin data-bqrr-back disabled={busy} onClick={onBack}>← 話へ戻る</PlateButton><PlateButton thin data-bqrr-pick disabled={busy || blind} onClick={onPick}>曲を選ぶ</PlateButton>{last.state === 'failed' ? <PlateButton data-bqrr-retry disabled={blind && bst.farmWhy === 'broken'} onClick={() => beatQuestRushSave(last)}>受け取り直す</PlateButton> : <PlateButton data-bqrr-again disabled={busy || blind} onClick={onAgain}>もう一回 ▶</PlateButton>}</div>
    </div>
  </div>);
};
const BEAT_QUEST_RUSH_MAT_NAMES = Object.freeze({ grass: '鈴なり草', note: '食べかけの音符', straw: '麦わらの弦', vane: '風車の羽根', stone: 'ひびき石', skin: '割れた太鼓の皮', rock: '大岩の鼓石' });
