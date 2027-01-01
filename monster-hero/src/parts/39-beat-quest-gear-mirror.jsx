// ── ビートクエストの装備の付け替え: 候補を着けた姿を、その場で見せる(社長 2027/1/1「装備変えるときに見た目がわかるようにしたい」) ──
// 見本の2案: A … 「今」と「替えた後」を左右に並べる / B … 大きな姿を1つ出し、その場で着替える(「今の姿」へ戻して見比べる)
//   印 BEAT_QUEST_MIRROR は切。切の間は 39-beat-quest-gear-board.jsx の今までの画面のまま。撮影の道具だけが window.__mhBeatQuestMirror で出す
// 見せるだけ。強さ・持ち物・保存・「装備の表示」は読むだけで書かない。姿は、ほかの画面と同じ焼いた絵(BeatQuestBody)を使い回す
const BEAT_QUEST_MIRROR = '';
const beatQuestMirrorOn = () => { const v = BEAT_QUEST_MIRROR || (typeof window !== 'undefined' && window.__mhBeatQuestMirror) || ''; return (v === 'A' || v === 'B') && BEAT_QUEST_WIELD.on() ? v : ''; };
const BEAT_QUEST_MIRROR_PX = 300; // 焼く大きさ。工房・ステータスと同じにして、同じ絵を使い回す
// 見える所: 武器は 'weapon'・防具とアクセは 39-beat-quest-wear-kit.jsx の部位。姿に出ない品は ''
const beatQuestMirrorPart = (x) => { if (!x) return ''; if (x.form) return 'weapon'; const a = typeof beatQuestWearNameOf === 'function' ? beatQuestWearNameOf(x) : null; return a ? beatQuestWearPart(a[0]) : ''; };
// 装備一式 gear を着けた隊員。show の部位は、「装備の表示」で消していても見せる
const beatQuestMirrorDress = (m, gear, show) => ({ ...BEAT_QUEST_WIELD.dress(m, gear), tryOn: show });
const beatQuestMirrorKey = (m, colors, before) => { const a = m.wield || m.worn ? BEAT_QUEST_WIELD.look(m) : null; return { arm: a, key: beatQuestArtKey('body', m.sp, colors, BEAT_QUEST_MIRROR_PX, before, a) }; };
// 候補に替えても姿が変わらないわけ(変わる時は '')
const beatQuestMirrorWhy = ({ m, now, next, sub, same }) => {
  const has = BEAT_QUEST_WEAR_IN.has && BEAT_QUEST_WEAR_IN.has(m.sp), grip = BEAT_QUEST_GRIP.has(m.sp), x = next || now;
  if (!same || !x) return '';
  if (x.form) return !grip ? '武器を持つ姿は、まだ無い' : sub ? '姿に出るのは、メインだけ' : '手に持つ姿は同じ';
  return !has ? '装備した姿は、まだ無い' : !beatQuestMirrorPart(x) ? 'この品は、姿に出ない' : '姿は同じ';
};
// 2枚の絵で変わった所だけを、ふわっと1度光らせる。体ごとの表は要らない(絵を 96 角に縮めて比べる)
const beatQuestMirrorGlow = async (box, from, to) => {
  if (!box || !from || !to || from === to) return;
  try { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch (e) {}
  const img = box.querySelector('img'), N = 96, px = async (u) => { const im = await msxFxLoadImg(u); if (!im) return null; const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), k = N / Math.max(im.naturalWidth, im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; x.drawImage(im, (N - w) / 2, N - h, w, h); return x; };
  const [a, b] = await Promise.all([px(from), px(to)]); if (!a || !b || !img || !img.isConnected || img.src !== to) return;
  const A = a.getImageData(0, 0, N, N).data, D = b.getImageData(0, 0, N, N), B = D.data; let n = 0;
  for (let i = 0; i < B.length; i += 4) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) * 2, on = d > 70; if (on) n++; B[i] = 255; B[i + 1] = 246; B[i + 2] = 200; B[i + 3] = on ? 255 : 0; }
  if (!n) return; b.putImageData(D, 0, 0);
  const cv = b.canvas, r = img.getBoundingClientRect(), o = box.getBoundingClientRect(), z = o.width / (box.offsetWidth || 1) || 1;
  box.querySelectorAll('canvas').forEach((c) => c.remove());
  Object.assign(cv.style, { position: 'absolute', left: `${(r.left - o.left) / z}px`, top: `${(r.top - o.top) / z}px`, width: `${r.width / z}px`, height: `${r.height / z}px`, objectFit: 'contain', objectPosition: 'center bottom', pointerEvents: 'none', opacity: '0' });
  box.appendChild(cv); const go = cv.animate ? cv.animate([{ opacity: 0 }, { opacity: 0.5, offset: 0.25 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }) : null, end = () => cv.remove(); if (go) go.finished.then(end, end); else end();
};
// 1つの姿。target の絵が焼けるまでは home(今の姿)を出す。続けて押しても、前の候補の絵は残さない
const BeatQuestMirrorBody = ({ home, target, id, glow = true }) => {
  const sp = home.sp, before = !!beatQuestBeforeSrc(sp), own = useBeatQuestBeforeColors(home, before), colors = before ? own || [] : Array.isArray(home.colors) ? home.colors : [], wait = before && own === undefined;
  const box = React.useRef(null), [, tick] = React.useState(0), H = beatQuestMirrorKey(home, colors, before), T = beatQuestMirrorKey(target, colors, before), same = H.key === T.key, ok = same || beatQuestArtDone.has(T.key);
  React.useEffect(() => { if (wait || ok) return undefined; let alive = true; void beatQuestBakeArt('body', sp, colors, BEAT_QUEST_MIRROR_PX, before, T.arm).then((u) => { if (alive && u) tick((n) => n + 1); }); return () => { alive = false; }; }, [T.key, wait, ok]);
  React.useEffect(() => { // 候補の絵に替わった時だけ光らせる
    const el = box.current; if (!el || same || !ok || !glow) return undefined; let done = false;
    const look = () => { const im = el.querySelector('img'), to = beatQuestArtDone.get(T.key); if (done || !im || !to || im.src !== to || !im.complete) return; done = true; void beatQuestMirrorGlow(el, beatQuestArtDone.get(H.key), to); };
    el.addEventListener('load', look, true); look(); return () => { done = true; el.removeEventListener('load', look, true); };
  }, [T.key, ok, glow]);
  return <div className="fg" ref={box} data-beat-quest-mirror-body={ok ? id : 'wait'}><BeatQuestBody m={ok ? target : home} size={BEAT_QUEST_MIRROR_PX} /></div>;
};
// 姿と比べ。now・next は { m, uid, cap }。why 変わらないわけ・score 総合力の差・msg 1〜2行の言葉
const BeatQuestMirror = ({ mode, bg, now, next, why, hid, score, msg, label = '替えた後', ...rest }) => {
  const [back, setBack] = React.useState(false), note = why || (hid ? 'ふだんは見せない部位' : '');
  React.useEffect(() => { setBack(false); }, [next.uid]);
  const cap = (q, name, tone) => <div className={`cp ${tone}`}><i>{name}</i>{q.cap}</div>, pic = <img className="bg" src={bg} alt="" draggable={false} />, say = note ? <p className="nt" data-beat-quest-mirror-why>{jaWrap(note)}</p> : null;
  return (<section className={`bqmr ${mode}`} data-beat-quest-mirror={mode} {...rest}><ViewCss>{BEAT_QUEST_MIRROR_CSS}</ViewCss>
    {mode === 'A' ? <><div className="two">
      <div className="st">{pic}<BeatQuestMirrorBody home={now.m} target={now.m} id="now" glow={false} /><em>今</em></div><div className="st nx">{pic}<BeatQuestMirrorBody home={now.m} target={next.m} id={next.uid} /><em>{label}</em>{say}</div>
      {cap(now, '今', 'now')}{cap(next, label, 'nx')}</div><div className="ft">{score}{msg}</div></>
      : <><div className="st">{pic}<BeatQuestMirrorBody home={now.m} target={back ? now.m : next.m} id={back ? 'now' : next.uid} />{back ? <em className="was">今の姿</em> : say}</div>
        <div className="as">{score}<SegSwitch data-beat-quest-mirror-back items={[{ id: 'now', label: '今の姿' }, { id: 'next', label }]} value={back ? 'now' : 'next'} onChange={(v) => setBack(v === 'now')} /></div>
        <div className="two">{cap(now, '今', 'now')}{cap(next, label, 'nx')}</div><div className="ft">{msg}</div></>}
  </section>);
};
const BEAT_QUEST_MIRROR_CSS = `
.bqmr{flex:1 1 0;min-height:0;color:#302214;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch;padding:5px 6px}.bqmr.A{display:flex;flex-direction:column}.bqmr.B{display:grid;grid-template:"st as" minmax(0,1fr) "two two" auto "ft ft" auto / minmax(0,1fr) 116px;gap:0 6px}
.bqmr .st{position:relative;min-width:0;min-height:0;overflow:hidden;border:1px solid #826441;background:#2c241b}.bqmr.B>.st{grid-area:st}
.bqmr .st>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:64% 30%;filter:brightness(.74)}
.bqmr .fg{position:absolute;inset:14% 0 3%;container-type:size;display:flex;align-items:flex-end;justify-content:center}
.bqmr .fg img{--s:min(100cqh,100cqw);flex:none;width:var(--s);height:var(--s);max-width:none;max-height:none;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 4px 4px #04060c99)}.bqmr .fg img[data-wield]{transform-origin:50% 100%}.bqmr.A .fg img{--s:min(100cqh,96cqw)}.bqmr.A .fg{inset-inline:6% -6%}.bqmr.A[data-arm="1"] .fg{inset-inline:3% -3%}.bqmr.A[data-arm="1"] .fg img{--s:min(100cqh,86cqw)}
.bqmr .fg[data-beat-quest-mirror-body=wait]::after{content:'着替え中…';position:absolute;right:6px;bottom:2px;padding:0 6px;font-size:11px;line-height:17px;font-weight:900;color:#fff4de;background:#1d1712cc;animation:bqmrWait .15s .25s both}@keyframes bqmrWait{from{opacity:0}}
.bqmr .st>em{position:absolute;left:0;top:0;padding:0 8px;font-size:12px;line-height:19px;font-weight:900;font-style:normal;color:#fff4de;background:#4b3521}.bqmr .nx.st{border-color:#8c3020}.bqmr .nx.st>em{background:#b3261e}
.bqmr .nt{position:absolute;left:0;right:0;bottom:0;margin:0;padding:2px 4px;text-align:center;font-size:11px;line-height:15px;font-weight:900;color:#fff4de;background:#1d1712e0}
.bqmr .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 6px}.bqmr.A .two{flex:1 1 0;min-height:0;grid-template-rows:minmax(0,1fr) auto}.bqmr.B .two{grid-area:two}
.bqmr .cp{min-width:0;min-height:49px;padding:2px 2px 0;font-size:11px;line-height:15px;font-weight:800}.bqmr[data-arm="1"] .cp{min-height:64px}.bqmr .cp i{font-style:normal}.bqmr.A .cp>i{display:none}.bqmr.B .cp>i{float:left;margin:1px 5px 0 0;padding:0 5px;font-size:10px;line-height:15px;color:#fff4de;background:#6b5233}.bqmr.B .cp.nx>i{background:#b3261e}
.bqmr .cp b.nm{display:block;font-size:13px;line-height:17px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqmr .cp span{display:block;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqmr .cp span span{display:inline}
.bqmr .ft{min-height:72px;border-top:1px solid #b79a6c;margin-top:3px;padding-top:1px}.bqmr.A .ft{flex:none}.bqmr.B .ft{grid-area:ft;min-height:34px}
.bqmr .vd{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;font-size:12px;line-height:22px;white-space:nowrap}.bqmr .vd .mo{flex-basis:100%;display:flex;gap:0 8px;font-size:11px;line-height:16px}.bqmr :is(.vd,.vd .bqk-score) .bqk-d.up{color:#1c6b34}.bqmr :is(.vd,.vd .bqk-score) .bqk-d.dn{color:#a32a1a}
.bqmr .as{grid-area:as;min-width:0;display:flex;flex-direction:column;justify-content:space-between;gap:4px}.bqmr .as .vd,.bqmr .as .vd .bqk-score,.bqmr .as .vd .mo{display:grid;gap:0;justify-items:start}.bqmr .as .vd .bqk-score{grid-template-columns:auto auto 1fr;align-items:baseline;gap:0 4px}.bqmr .as .vd .bqk-score>:is(span:first-child,.bqk-d){grid-column:1/-1}.bqmr .as .vd .mo{line-height:17px;margin-top:3px}
.bqmr .as .mhg-seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}.bqmr .as .mhg-seg button{min-width:0;min-height:44px;padding:0 1px;font-size:11px;letter-spacing:-.04em;white-space:nowrap}
.bqmr .ft p{margin:0;font-size:12px;line-height:16px;font-weight:900;color:#5a2a12}.bqmr .ft p.msg{color:#8c3020}
.bqgb[data-mirror]>main>.bqgb-list{flex:none;height:244px;padding-top:9px;scroll-padding:9px 0}.mhqg.bqgb[data-mirror] .bqgb-list{gap:6px}
.mhqg.bqgb[data-mirror] .bqgb-c{min-height:68px;padding:4px 8px 4px 5px}.mhqg.bqgb[data-mirror] .bqgb-c .sts{display:none}.mhqg.bqgb[data-mirror] .bqgb-c :is(.say,.tn b,.bqk-pw){white-space:nowrap}.mhqg.bqgb[data-mirror] .bqgb-c .say{overflow:hidden;text-overflow:ellipsis}.mhqg.bqgb[data-mirror] .bqgb-c .tn{flex-wrap:nowrap;white-space:nowrap;overflow:hidden}.mhqg.bqgb[data-mirror] .bqgb-c .tn>*{flex:none}.mhqg.bqgb[data-mirror] .bqgb-c .bqk-pw .rk{display:none}
@media(orientation:portrait) and (max-height:700px){.bqgb[data-mirror] .mhqg-who{display:none}.bqgb[data-mirror]>main>.bqgb-list{height:172px;padding-top:8px;scroll-padding:8px 0}.mhqg.bqgb[data-mirror] .bqgb-list{gap:4px}.mhqg.bqgb[data-mirror] .bqgb-c{min-height:50px;height:50px;padding:2px 6px 2px 3px}.mhqg.bqgb[data-mirror] .bqgb-c.bqgb-c>.ic{width:42px;height:42px}.bqgb[data-mirror] .bqgb-c[data-beat-quest-arm-candidate] .say{display:none}.bqgb[data-mirror] .bqgb-c:has(>.rec) .ds>span{visibility:hidden}
 .bqmr{padding:3px 5px}.bqmr .cp.cp{min-height:34px}.bqmr.A .cp.cp{min-height:19px}.bqmr .cp .lo,.bqmr.A .cp span{display:none}.bqmr.A .ft{min-height:36px}.bqmr .ft{margin-top:2px}.bqmr.B .ft{min-height:17px}.bqmr .vd{line-height:19px;gap:0 6px}.bqmr .vd .mo{display:none!important}.bqmr .ft p{font-size:11px;line-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqmr .ft p:nth-of-type(n+2){display:none}.bqmr .vd .bqk-score b{font-size:17px}.bqmr.B .cp b.nm{font-size:12px;letter-spacing:-.03em}.bqmr.B .cp>i{margin-right:3px;padding:0 3px}}
@media(orientation:landscape) and (max-height:480px){.bqgb[data-mirror]>main>.bqmr{grid-column:1;grid-row:2}.bqgb[data-mirror]>main>.bqgb-list{height:auto}.bqmr{padding:3px 5px}.bqmr.A .ft{min-height:36px}.bqmr .ft{margin-top:2px}.bqmr .vd{line-height:19px}.bqmr .ft p{font-size:11px;line-height:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqmr .ft p:nth-of-type(n+2){display:none}.bqmr .vd .bqk-score b{font-size:17px}.bqmr .cp.cp{min-height:34px}.bqmr .cp .lo,.bqmr.A .vd .mo{display:none}
 .bqmr.B{grid-template:"st two" auto "st ft" minmax(0,1fr) "st as" auto / minmax(0,1.15fr) minmax(0,1fr)}.bqmr.B .two{grid-template-columns:minmax(0,1fr);align-content:start;gap:2px}.bqmr.B .ft p{white-space:normal}.bqmr.B .as .vd{display:flex;gap:0 8px}.bqmr.B .as .vd .bqk-score{display:inline-flex;gap:0 5px}.bqmr.B .as .mo{display:none}.bqmr.B .as .mhg-seg button{min-height:44px}}`;
