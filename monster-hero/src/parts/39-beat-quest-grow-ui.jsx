// ── ビートクエスト: 「育てる」の、装備を選ぶ所(2段の格子)と「強化」「重ねる」の札(社長 12/26・r1226-086)。武器・防具・アクセで同じ物を使う ──
// する事は上の札(39-beat-quest-auto-ui.jsx の BeatQuestGrowTabs)で切り替え、1つだけ大きく出す。数字と材料は使う画面が渡す。ここは見せ方だけ
const BQG_GROW_CSS = `
.mhqg .bqg-pick{position:relative;flex:none;padding:4px 12px 4px;background:#1c1611}
.bqg-pick>p{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 3px;font-size:13px;line-height:18px;font-weight:900;color:#ffefd7;white-space:nowrap}.bqg-pick>p b{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--fr)}.bqg-pick>p span{flex:none;font-size:11px;color:#ebd6b8}
.bqg-pick .ls{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:62px;gap:6px;overflow:hidden auto;max-height:130px;scrollbar-width:none;overscroll-behavior:contain}.bqg-pick .ls::-webkit-scrollbar{display:none}
.bqg-pick .ls button{position:relative;min-width:0;padding:3px;background:#2b231a;border:1px solid #6a5337;border-bottom:3px solid var(--fr)}.bqg-pick .ls button[aria-pressed=true]{border:3px solid #fde047;background:#4a3c22;padding:1px}
.bqg-pick .ls img{width:100%;height:100%;object-fit:contain}
.bqg-pick .ls i{position:absolute;right:1px;bottom:1px;padding:0 4px;background:#0d0905e6;color:#fff;font-size:13px;line-height:16px;font-style:normal;font-weight:900}.bqg-pick .ls i.st{right:auto;left:1px;bottom:auto;top:1px;font-size:11px;line-height:14px;padding:0 3px;color:#fcd34d;letter-spacing:-1px}
/* 2段に入りきらない時: 3段めの頭を少し見せ、下に印を出す */
.bqg-pick.more .ls{max-height:142px}.bqg-pick .mo{position:absolute;left:0;right:0;bottom:0;height:20px;display:grid;place-items:end center;background:linear-gradient(#1c161100,#1c1611 75%);color:#fde047;font-size:12px;line-height:14px;font-style:normal;pointer-events:none}
.bqg-card{flex:none;padding:8px 12px 6px}
.bqg-c{display:grid;grid-template-columns:72px auto minmax(0,1fr);gap:2px 8px;align-content:center;padding:8px 10px;background:#e9d7b0 url(images/ui/beat-quest-battle/battle-party-cloth.png) center/cover;border:1px solid #826441;border-radius:8px;color:#302215;font-size:13px;line-height:1.35;font-weight:700}
.bqg-c>:is(img,svg){width:72px;height:72px;object-fit:contain;grid-row:1/3;align-self:center}.bqg-c h4{grid-area:1/2;margin:0;font-size:16px;line-height:1.25;font-weight:900}.bqg-c .lvl{grid-area:2/2;margin:0;font-size:20px;line-height:1.25;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}
.bqg-c .vs{grid-area:1/3/3/4;display:grid;align-content:center}.bqg-c .v{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:center;gap:0 5px;margin:0;white-space:nowrap;font-variant-numeric:tabular-nums}.bqg-c .v small{flex:0 0 100%;text-align:center;line-height:1.1;font-size:13px;font-weight:700}.bqg-c .v em{font-style:normal;font-size:28px;line-height:1.15;font-weight:900;color:#1d5a35}
/* 2行から: 名前・今・→・後 の4列で縦をそろえる。数字の欄は中身の幅を先に取り、残りを「+9 → +10」へ(重ねない) */
/* 矢印と数字の幅は端末の字で変わるので、広い字でも当たらない大きさにする */
.bqg-c:has(.two){grid-template-columns:52px minmax(0,1fr) auto}.bqg-c:has(.two)>:is(img,svg){width:52px;height:52px}.bqg-c:has(.two) .lvl{font-size:16px;letter-spacing:-.02em}
.bqg-c .two{grid-template-columns:repeat(4,auto);justify-content:end;align-items:baseline;column-gap:6px;padding:0 4px 0 6px}.bqg-c .two .v{display:contents}.bqg-c .two .v small{text-align:left}.bqg-c .two .v span{text-align:right}.mhqg .bqg-c .two .v em{grid-column:4;text-align:right;font-size:20px;line-height:1.1}.mhqg .bqg-c .many.four .v em{font-size:17px}
.mhqg .bqg-c .nt{color:#302215}.bqg-c .nt{grid-column:1/-1;align-self:center;margin:0;text-align:center;font-size:13px;line-height:1.35;word-break:auto-phrase}.bqg-c .nt b{font-weight:900;font-size:15px}.bqg-c .nt .k{display:inline-block}.bqg-c .nt .k+.k{margin-left:8px}.bqg-c .nt .ng{color:#a3281c}
.bqg-c>.mhg-plate{grid-column:1/-1;width:100%;height:44px;min-height:44px;padding:0 4px;font-size:16px}.bqg-c.off{min-height:92px}.bqg-c.off>:is(img,svg){opacity:.55}
/* 横に送る列: 右に続きがある間の印 */
.bqg-more{position:sticky;right:0;z-index:1;flex:0 0 26px;margin-left:-30px;align-self:stretch;display:grid;place-items:center;background:linear-gradient(90deg,#28251d00,#28251d 60%);color:#fde047;font-size:14px;pointer-events:none}.bqg-more[hidden]{display:none}
/* 武器・防具・アクセの切り替え: 絵の欄の下に1列。絵や一言に重ねない */
.bqg-left{flex:1 1 0;min-height:0;display:flex;flex-direction:column}.bqg-left>:first-child{flex:1 1 0;min-height:0}
.mhqg .bqc-kd{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:3px 10px;background:#17120c}.mhqg .bqc-kd button{min-width:0;height:44px;display:flex;align-items:center;justify-content:center;gap:4px;padding:0;background:#201a13;border:1px solid #6a5337;color:#ebd6b8;font-size:13px;font-weight:700}.mhqg .bqc-kd button[aria-pressed=true]{border:2px solid #fde047;background:#3a3020;color:#fff3cb}.mhqg .bqc-kd img{width:24px;height:24px;object-fit:contain}
@media(max-width:340px){.bqg-pick .ls{grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:48px;gap:4px;max-height:100px}.bqg-pick.more .ls{max-height:112px}.bqg-card{padding:5px 8px 4px}.bqg-c{grid-template-columns:52px auto minmax(0,1fr);column-gap:5px;padding:5px 6px}.bqg-c>:is(img,svg){width:52px;height:52px}.bqg-c h4{font-size:15px}.bqg-c .lvl{font-size:18px}.bqg-c .v em{font-size:24px}.bqg-c .v{column-gap:3px}.bqg-c .two{column-gap:5px}.bqg-c .v :is(small,span){font-size:11px}.bqg-c .two .v :is(small,span){font-size:12px}.bqg-c:has(.two){grid-template-columns:40px minmax(0,1fr) auto}.bqg-c:has(.two)>:is(img,svg){width:40px;height:40px}.bqg-c:has(.two) .lvl{font-size:15px;letter-spacing:-.02em}.bqg-c .two{padding:0 2px 0 4px;column-gap:4px}.mhqg .bqg-c .two .v em{font-size:18px}.mhqg .bqg-c .many .v em{font-size:17px;line-height:1.05}.mhqg .bqg-c .many.four .v em{font-size:16px}.bqg-c .nt{font-size:11px}.bqg-c .nt b{font-size:13px}.mhqg.bqf .bqf-stage{min-height:92px}.mhqg.bqf .bqf-rows{flex:none}.mhqg.bqf .bqf-foot{padding-bottom:6px}
 .bqg-left{min-height:138px}.bqg-left~.bqg-pick{padding-block:3px 2px}.bqg-left~.bqg-pick.more .ls{max-height:104px}.bqg-left~.bqg-card{padding-block:3px 2px}.bqg-left~.bqg-card .bqg-c{padding-block:2px;row-gap:0}.bqg-left~:is(.bqg-pick,.rt) p:first-child:has(>b+span){display:none}.mhqg .bqg-left~.bqf-foot{padding-block:0 4px}}`;
const BQG_GROW_WIDE_CSS = `
/* 横: 左に絵の欄と、その品の「鍵」「分解」。右に、選ぶ所とする事の札を全部見せる(送らない) */
.mhqg.bqf{grid-template-rows:auto auto auto minmax(0,1fr) auto}.mhqg.bqf>:is(.bqg-pick,.bqg-card,.bqf-rows){grid-column:2}.mhqg.bqf>:is(.bqg-left,.bqf-stage){grid-area:2/1/5/2;min-height:0}.mhqg.bqf>.bqf-foot{grid-area:5/1;padding:5px 10px 8px}.mhqg.bqf>.bqg-card{grid-row:4/6}
.bqf .bqg-left>.bqf-stage{grid-area:auto}.bqq>.bqg-left{grid-area:2/1}.bqf .bqf-foot:empty{display:none}.bqf .bqf-rows{padding-top:2px;overflow:visible}.bqg-card{display:grid;min-height:0}.bqq .rt .bqg-card{flex:1 1 0}
.bqg-pick .ls{grid-template-columns:repeat(8,minmax(0,1fr));grid-auto-rows:54px;max-height:114px}.bqg-pick.more .ls{max-height:122px}.bqg-c{grid-template-columns:48px minmax(0,1fr) minmax(0,1.15fr);gap:0 10px;padding:6px 10px}.bqg-c>:is(img,svg){width:48px;height:48px}.bqg-c .nt{grid-area:3/1/4/3}.bqg-c>.mhg-plate{grid-area:3/3}.bqg-c.off .nt{grid-area:3/1/4/4}
/* 2行までは、絵・「+5 → +6」・数字の3列 */
.bqg-c:has(.two:not(.many)){grid-template-columns:48px minmax(0,1fr) minmax(0,1.15fr)}.bqg-c:has(.two:not(.many))>:is(img,svg){width:48px;height:48px}
/* 3行からは、絵(左の欄に大きくある)を外して横いっぱいに、2列×2段。その下は、左に「+5 → +6」と費用・右にボタン(下に切れないように) */
.bqg-c:has(.many)>:is(img,svg){display:none}.bqg-c:has(.many){grid-template-columns:auto minmax(0,1fr) minmax(0,1.15fr)}.bqg-c:has(.many) h4{grid-area:2/1;align-self:end}.bqg-c:has(.many) .lvl{grid-area:2/2;align-self:end;font-size:18px;line-height:1.2}.bqg-c:has(.many)>.mhg-plate{grid-area:2/3/4/4;align-self:center}.bqg-c .vs.many{grid-area:1/1/2/4;grid-template-columns:repeat(2,auto 1fr auto auto);justify-content:stretch;column-gap:5px;padding:2px 0}.mhqg .bqg-c .many .v em,.mhqg .bqg-c .many.four .v em{grid-column:auto;font-size:18px}.bqg-c .many .v:nth-child(odd) em{margin-right:22px}
/* 「作る」の武器: 高さがある横は、2段で全部見せる */
@media(min-height:341px){.bqq.crf .bd .wp:not(.uq,.six){display:grid;grid-template-columns:repeat(10,minmax(0,1fr));margin-right:0;overflow:visible}.bqq.crf .bd .wp:not(.uq,.six) button{height:42px;aspect-ratio:auto}}
@media(max-height:340px){.bqg-c:has(.two:not(.many)){grid-template-columns:40px minmax(0,1fr) minmax(0,1.15fr)}.bqg-c:has(.two:not(.many))>:is(img,svg){width:40px;height:40px}.bqg-c:has(.two:not(.many)) .lvl{font-size:14px;letter-spacing:-.03em}.bqg-c .vs.many{column-gap:3px}.bqg-c:has(.many) .lvl{font-size:15px}.mhqg .bqg-pick{padding-block:1px 2px}.bqg-pick>p{margin:0;font-size:11px;line-height:14px}.bqg-pick .ls{grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:44px;gap:4px;max-height:92px}.bqg-pick.more .ls{max-height:96px}.bqg-card{padding:3px 8px 6px}
 .bqg-c{grid-template-columns:40px minmax(0,1fr) minmax(0,1.15fr);gap:0 5px;padding:4px 6px;line-height:1.2}.bqg-c>:is(img,svg){width:40px;height:40px}.bqg-c h4{font-size:14px;line-height:1.2}.bqg-c .lvl{font-size:16px;line-height:1.2}.bqg-c .v em{font-size:22px}.mhqg .bqg-c .two .v em{font-size:16px}.mhqg .bqg-c .many .v em,.mhqg .bqg-c .many.four .v em{font-size:14px}.bqg-c .vs.many{padding:0}.bqg-c .many .v:nth-child(odd) em{margin-right:6px}.bqg-c .v{column-gap:3px}.bqg-c .v :is(small,span){font-size:11px}.bqg-c .nt{font-size:11px;line-height:1.2}.bqg-c .nt b{font-size:13px}.bqg-c.off{min-height:0}.mhqg.bqf>.bqf-foot{padding:2px 8px 5px}}`;
// 絵の欄と、その下の「武器・防具・アクセ」
const BeatQuestGrowLeft = ({ kind, onKind, children }) => (beatQuestGcOn() && onKind ? <div className="bqg-left">{children}<BeatQuestGcKinds kind={kind} onKind={onKind} /></div> : children);
// 装備を選ぶ所。2段に入りきらない時は、下に続きの印を出す。開いた時・選び直した時は、選んだ物が見える所まで送る
const BeatQuestGrowPick = ({ name, count, place, children, at }) => {
  const box = React.useRef(null), [more, setMore] = React.useState(false), [end, setEnd] = React.useState(false);
  const look = () => { const x = box.current; if (x) { setMore(x.scrollHeight - x.clientHeight > 14); setEnd(x.scrollHeight - x.clientHeight - x.scrollTop < 8); } };
  React.useEffect(() => { const x = box.current; if (!x) return undefined; const p = x.querySelector('[aria-pressed=true]'); if (p) { const a = p.getBoundingClientRect(), b = x.getBoundingClientRect(); if (a.top < b.top - 1 || a.bottom > b.bottom - 12) x.scrollTop += a.top - b.top; } look(); const o = new ResizeObserver(look); o.observe(x); return () => o.disconnect(); }, [at, count]);
  return <div className={`bqg-pick${more ? ' more' : ''}`} data-beat-quest-grow-pick={more ? (end ? 'end' : 'more') : ''}><p><b>{name}</b><span>{place} {count}{place === '武器' ? '本' : 'つ'}</span></p><div className="ls" ref={box} onScroll={look} aria-label={`持っている${place}`}>{children}</div>{more && !end ? <i className="mo" aria-hidden="true">▼</i> : null}</div>;
};
// 横に送る列の最後に置く。右に続きがある間だけ ▶ を出す
const BeatQuestGrowMore = () => {
  const me = React.useRef(null), [more, setMore] = React.useState(false);
  React.useEffect(() => { const x = me.current && me.current.parentElement; if (!x) return undefined; const look = () => setMore(x.scrollWidth - x.clientWidth - x.scrollLeft > 14); look(); const o = new ResizeObserver(look); o.observe(x); x.addEventListener('scroll', look, { passive: true }); return () => { o.disconnect(); x.removeEventListener('scroll', look); }; });
  return <span ref={me} className="bqg-more" aria-hidden="true" hidden={!more} data-beat-quest-grow-more={more ? 'more' : ''}>▶</span>;
};
// する事の札。rows … [名前, 今, 次](変わる数字を大きく。3つからは1行に1つずつ詰める) / note … 使う物 / off … まだ開いていない・上限の時の1行 / go … ボタン
const BeatQuestGrowCard = ({ id, attr, name, art, from = '', to = '', rows = [], note = null, off = '', go = null, more = null }) => (
  <div className="bqg-card"><section className={`bqg-c${off ? ' off' : ''}`} {...{ [attr]: id }}>{art}<h4>{name}</h4><p className="lvl">{from}{to ? ` → ${to}` : ''}</p>
    {off ? <p className="nt">{off}</p> : <><div className={`vs${rows.length > 2 ? ` two many${rows.length > 3 ? ' four' : ''}` : rows.length > 1 ? ' two' : ''}`}>{rows.map(([k, a, b]) => <p key={k} className="v"><small>{k}</small>{a ? <><span>{a}</span><span>→</span></> : null}<em>{b}</em></p>)}</div><p className="nt">{note}</p>{go}{more}</>}</section></div>
);
// 成功率と、かけらの使う数・持っている数
const BeatQuestGrowCost = ({ rate, cost, have }) => <><span className="k">成功 <b>{bqfPct(rate)}</b></span> <span className="k">かけら <b className={have < cost ? 'ng' : ''}>{cost}</b>/{have.toLocaleString()}</span></>;
