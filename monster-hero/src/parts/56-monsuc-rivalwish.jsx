// ===== モンヒロサクセスの「この育成のライバル(1人)」と「助手からのお願い」(2026-12-22 社長: ライバルは同じ1人・強さとごほうびはいまのまま / お願いは能力ポイント10・3種類) =====
// 計算と覚えることは芯(data/monhero-success.js の rv1・wish)。始めるときに印が入の育成だけが項目を持つ。古い育成・途中の育成は今までどおり。
// 台本: script/rival-one.js・script/wish.js(下書き)。公開の印 RELEASE_FLAGS.monsucRivalOne・monsucWish(どちらも偽)の後ろ。
const msxRv1On = () => (typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.monsucRivalOne === true || RELEASE_FLAGS.monsucBeta4 === true)) || (typeof window !== 'undefined' && window.__MSX_RV1 === true);
const msxWishOn = () => (typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.monsucWish === true || RELEASE_FLAGS.monsucBeta4 === true)) || (typeof window !== 'undefined' && window.__MSX_WISH === true);
const msxWishGoal = (w) => (w.k === 'train' ? `${MSX_STAT_NAME[w.stat]}を${w.need}回きたえる` : w.k === 'shugyo' ? '修行に1回行く' : '大会で1回勝つ');
const msxRv1Rec = (rv) => (rv && (rv.w || rv.l) ? `${rv.w}勝${rv.l}敗` : 'まだ対戦なし');
// 大会の札・対戦前に付ける「2勝1敗」。1人に決めた育成の、そのライバルのときだけ
const msxRv1RecOf = (s, o) => (s && s.rv1 && o && (o.rival === true || o.rival) && (o.name === s.rv1.name || (o.rival && o.rival.name === s.rv1.name)) ? msxRv1Rec(s.rv1) : '');
const MSX_RW_CSS = `
.msx .rw-goal{margin:6px 0 0;padding:8px 12px;border-radius:9px;background:#fff6de;border:2px solid #6b4324;color:#3b2415;text-align:center;font-weight:900;box-shadow:0 3px 0 #2b1708}
.msx .rw-goal b{display:block;font-size:20px;line-height:1.35}.msx .rw-goal small{display:block;font-size:13px;color:#7a5a34}.msx .rw-goal em{font-style:normal;color:#b8361a}
.msx .rw-foe{position:absolute;right:4%;bottom:26%;height:44%;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 5px 4px #0007)}
.msx .rw-rec{position:absolute;right:8px;top:8px;z-index:3;background:#fff6de;border:2px solid #6b4324;border-radius:8px;padding:3px 10px;color:#3b2415;font-size:13px;font-weight:900;text-align:center;line-height:1.3}.msx .rw-rec b{display:block;font-size:16px}
.msx .v-chip.rw-chip{background:#fff6de;color:#3b2415;border:1px solid #6b4324}
.msx .v-ft.rw-two>button{min-height:48px}
`;
function MsxWishChip({ w }) {
  return w ? <span className="v-chip rw-chip" data-msx-wish-chip>お願い {msxWishGoal(w)}<small className="v-chip-sub">{w.need > 1 ? `${Math.min(w.n, w.need)}/${w.need}回・` : ''}あと{w.left}ターン</small></span> : null;
}
// お願い・その結果・ライバルとの場面。どれも1枚の絵+会話+押すまで待つボタン
function MsxRivalWish({ run, setRun, v, ev, ctx, bondLv, onDone }) {
  const { SUC, script: se } = msxSuc; const s = run.s; const ph = run.phase; const o = run.out || {};
  const isRv = ph === 'rv1'; const rs = isRv ? (o.key ? { ...o, rival: SUC.rv1Of(s) } : null) : null; const w = ph === 'wish' ? (o.wish || SUC.wishDue(s)) : o.wish;
  const c2 = { ...ctx, bond: bondLv, stat: w && w.stat ? MSX_STAT_NAME[w.stat] : undefined, rival: s.rv1 ? s.rv1.name : undefined };
  const say = (sc) => { try { const e = se && se.event ? se.event(sc, c2) : null; return e ? [...(e.lines || []), ...(e.after || [])] : []; } catch (e) { return []; } };
  const lines = isRv ? say(`ev.rv1.${o.key}`) : ph === 'wishres' ? say(`ev.wish.${o.r}`) : o.picked ? say(`ev.wish.${o.picked}`) : w ? say(`ev.wish.ask.${w.k}`) : [];
  const ex = (lines.find((l) => l.who === s.aid) || {}).e || 'happy';
  const answer = (yes) => { const x = SUC.wishAnswer(s, yes); setRun({ ...run, s: x.state, out: { wish: w, picked: yes ? 'a' : 'b' } }); };
  const foe = isRv && rs && rs.rival; const nameOf = (l) => (l.who === 'narr' ? null : msxAidName(l.who));
  return <>
    <MsxBand s={s} v={v} ev={ev}/>
    <div className="v-scene" style={{ flex: '1 1 0' }} data-msx-rw={ph} data-msx-rw-key={o.key || o.r || o.picked || (w && w.k) || ''}><style>{MSX_RW_CSS}</style>
      <img className="bg" src={msxSceneBg(s.turn).bg} alt=""/><div className="sh"/>
      <div className="gr" style={{ left: '30%', bottom: 'calc(26% - 5px)' }}/><MsxMonArt run={run} className="mon" style={{ left: '30%', bottom: '26%', height: '40%' }} live/>
      {foe ? (Array.isArray(foe.colors) && foe.colors.some(Boolean) && typeof DyedMonsterImage === 'function' ? <DyedMonsterImage baseId={foe.species} src={msxMonImg(foe.species)} masuColors={foe.colors} alt="" draggable={false} className="rw-foe"/> : <img className="rw-foe" src={msxMonImg(foe.species)} style={monsterArtStyle(msxMonImg(foe.species))} alt=""/>)
        : <img src={msxBody(s.aid, ex)} alt="" style={{ position: 'absolute', right: '-3%', bottom: '17%', height: '80%', width: '56%', objectFit: 'contain', objectPosition: 'right bottom' }}/>}
      <MsxEvHead kind={isRv ? 'cup' : 'days'} label={isRv ? 'ライバル' : `${msxAidName(s.aid)}からのお願い`} title={isRv ? (s.rv1 ? s.rv1.name : '') : ph === 'wishres' ? (o.r === 'done' ? 'お願いがかなった' : 'また今度') : w ? msxWishGoal(w) : ''}/>
      {isRv && s.rv1 ? <div className="rw-rec" data-msx-rv1-rec><small>{msxBreederLabel(foe && foe.breeder ? foe.breeder : '', s.rv1.kind)}</small><b>{msxRv1Rec(s.rv1)}</b></div> : null}
      <div className="v-talk">{lines.slice(0, 3).map((l, i) => <div key={i}>{nameOf(l) ? <span className="who">{nameOf(l)}</span> : null}{nameOf(l) ? `「${l.t}」` : l.t}</div>)}</div>
    </div>
    {ph === 'wish' && w ? <div className="rw-goal" data-msx-wish-goal><b>{msxWishGoal(w)}</b><small>{o.picked === 'b' ? '断っても、減る物はない' : <>{w.len || 6}ターンのあいだ・かなうと <em>能力ポイント +{w.pts || 10}</em></>}</small></div> : null}
    {ph === 'wishres' ? <div className="rw-goal" data-msx-wish-res={o.r}><b>{o.r === 'done' ? <em>能力ポイント +{o.pts}</em> : '減った物はない'}</b><small>{o.wish ? <>{msxWishGoal(o.wish)}{o.wish.need > 1 ? ` ${Math.min(o.wish.n, o.wish.need)}/${o.wish.need}回` : ''}</> : null}</small></div> : null}
    <div className="v-ft rw-two" style={{ marginTop: 8 }}>{ph === 'wish' && w && !o.picked
      ? <><button type="button" onClick={() => answer(false)} data-msx-wish-no>やめておく</button><button type="button" className="go" onClick={() => answer(true)} data-msx-wish-yes>やってみる ▶</button></>
      : <button type="button" className="go" onClick={() => onDone(run)} data-msx-rw-next>次へ ▶</button>}</div>
  </>;
}
// ターンのはじめに見せる物があれば、その段を返す(無ければ null)。順番: お願いの結果 → ライバル → 新しいお願い
const msxRwNext = (SUC, r0) => {
  const s = r0.s; if (!s || s.over || s.battle) return null;
  if (s.wish) { const c = SUC.wishCheck(s); if (c.out.r) return { ...r0, s: c.state, phase: 'wishres', out: { r: c.out.r, pts: c.out.pts, wish: c.out.wish }, log: [...(r0.log || []), { turn: s.turn, t: c.out.r === 'done' ? `お願いがかなった(${msxWishGoal(c.out.wish)}・能力ポイント +${c.out.pts})` : `お願いはまた今度(${msxWishGoal(c.out.wish)})` }].slice(-20) }; }
  const sc = s.rv1 ? SUC.rv1Scene(s) : null; if (sc) return { ...r0, phase: 'rv1', out: { key: sc.key } };
  const d = s.wish ? SUC.wishDue(s) : null; if (d) return { ...r0, phase: 'wish', out: { wish: d } };
  return null;
};
