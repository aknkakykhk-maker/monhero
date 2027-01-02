// ── ビートクエストの装備の付け替え: 候補を着けた姿を、その場で大きく見せる(社長 2027/1/1「装備変えるときに見た目がわかるようにしたい」・決め r1226-839「大きな姿1つ」) ──
// 候補を押すと着替え、「今の姿」で戻して見比べる。39-beat-quest-gear-board.jsx の「替える」の画面が使う
// 見せるだけ。強さ・持ち物・保存・「装備の表示」は読むだけで書かない。姿は、ほかの画面と同じ焼いた絵(BeatQuestBody)を使い回す
const BEAT_QUEST_MIRROR_PX = 300; // 焼く大きさ。ほかの画面(BEAT_QUEST_OUTFIT_PX)と同じにして、同じ絵を使い回す
// 見える所: 武器は 'weapon'・防具とアクセは 39-beat-quest-wear-kit.jsx の部位。姿に出ない品は ''
const beatQuestMirrorPart = (x) => { if (!x) return ''; if (x.form) return 'weapon'; const a = typeof beatQuestWearNameOf === 'function' ? beatQuestWearNameOf(x) : null; return a ? beatQuestWearPart(a[0]) : ''; };
// 装備一式 gear を着けた隊員。show の部位は、「装備の表示」で消していても見せる
const beatQuestMirrorDress = (m, gear, show) => ({ ...beatQuestOutfit(m, gear), tryOn: show });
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
  const img = box.querySelector('img'), N = 96, room = (u) => { const { z, at } = beatQuestBodyReach.get(u) || { z: 1, at: [0, 0] }; return [z, (z - 1) / 2 - at[0], z - 1 - at[1]]; }, [Z, X, Y] = room(to), px = async (u) => { const [z, a, b] = room(u), im = await msxFxLoadImg(u); if (!im) return null; const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), k = N / Z; x.drawImage(im, (X - a) * k, (Y - b) * k, z * k, z * k); return x; }; // まわりの空きが違う2枚は、体の場所でそろえて比べる
  const [a, b] = await Promise.all([px(from), px(to)]); if (!a || !b || !img || !img.isConnected || img.src !== to) return;
  const A = a.getImageData(0, 0, N, N).data, D = b.getImageData(0, 0, N, N), B = D.data; let n = 0;
  for (let i = 0; i < B.length; i += 4) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) + Math.abs(A[i + 3] - B[i + 3]) * 2, on = d > 70; if (on) n++; B[i] = 255; B[i + 1] = 246; B[i + 2] = 200; B[i + 3] = on ? 255 : 0; }
  if (!n) return; b.putImageData(D, 0, 0);
  const cv = b.canvas; cv.style.cssText = img.style.cssText; // 画面を回していても合うように、絵と同じ置き方をそのまま写す
  box.querySelectorAll('canvas').forEach((c) => c.remove());
  Object.assign(cv.style, { position: 'absolute', left: `${img.offsetLeft}px`, top: `${img.offsetTop}px`, width: `${img.offsetWidth}px`, height: `${img.offsetHeight}px`, maxWidth: 'none', maxHeight: 'none', transformOrigin: getComputedStyle(img).transformOrigin, objectFit: 'contain', objectPosition: 'center bottom', pointerEvents: 'none', opacity: '0' });
  box.appendChild(cv); const go = cv.animate ? cv.animate([{ opacity: 0 }, { opacity: 0.5, offset: 0.25 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' }) : null, end = () => cv.remove(); if (go) go.finished.then(end, end); else end();
};
// 1つの姿。target の絵が焼けるまでは home(今の姿)を出す。続けて押しても、前の候補の絵は残さない
//   絵を読めない時は、今の姿のまま、その事を書く(もう1度選び直すと、読み直す)
//   ahead … 一覧の先頭の候補。いま見せる姿ができて手が空いたら、1つずつ先に焼いておく(初めて押した時に待たせない)
const BeatQuestMirrorBody = ({ home, target, id, ahead = [] }) => {
  const sp = home.sp, before = !!beatQuestBeforeSrc(sp), own = useBeatQuestBeforeColors(home, before), colors = before ? own || [] : Array.isArray(home.colors) ? home.colors : [], wait = before && own === undefined;
  const box = React.useRef(null), [round, tick] = React.useState(0), [lost, setLost] = React.useState('') /* 絵を読めなかった姿 */, H = beatQuestMirrorKey(home, colors, before), T = beatQuestMirrorKey(target, colors, before), same = H.key === T.key, ok = same || beatQuestArtDone.has(T.key);
  const bad = !ok && lost === T.key;
  React.useEffect(() => { // 続けて押して、できた絵がもう控えに無い時は、もう1度作る。読めない時は、そこで待つのをやめる
    if (wait || ok || bad) return undefined; let alive = true;
    void beatQuestBakeArt('body', sp, colors, BEAT_QUEST_MIRROR_PX, before, T.arm).catch(() => null).then((u) => { if (!alive) return; if (u) tick((n) => n + 1); else setLost(T.key); }); return () => { alive = false; };
  }, [T.key, wait, ok, bad, round]);
  React.useEffect(() => { setLost(''); if (!wait && beatQuestArtDone.has(H.key)) void beatQuestBakeArt('body', sp, colors, BEAT_QUEST_MIRROR_PX, before, H.arm); /* 「今の姿」の絵を、いちばん新しく使った物にしておく(候補をたくさん見ても、控えから外れない) */ }, [H.key, T.key, wait]);
  React.useEffect(() => {
    if (wait || !ok || !beatQuestArtDone.has(H.key)) return undefined; let alive = true;
    const t = setTimeout(async () => { for (const q of ahead) { const A = beatQuestMirrorKey(q, colors, before); if (!alive) return; if (!beatQuestArtDone.has(A.key)) { await beatQuestBakeArt('body', sp, colors, BEAT_QUEST_MIRROR_PX, before, A.arm); await new Promise((done) => setTimeout(done, 60)); } } }, 350);
    return () => { alive = false; clearTimeout(t); };
  }, [H.key, T.key, wait, ok, ahead.length]);
  React.useEffect(() => { // 候補の絵に替わった時だけ光らせる
    const el = box.current; if (!el || same || !ok) return undefined; let done = false;
    const look = () => { const im = el.querySelector('img'), to = beatQuestArtDone.get(T.key); if (done || !im || !to || im.src !== to || !im.complete) return; done = true; void beatQuestMirrorGlow(el, beatQuestArtDone.get(H.key), to); };
    el.addEventListener('load', look, true); look(); return () => { done = true; el.removeEventListener('load', look, true); };
  }, [T.key, ok]);
  return <><div className="fg" data-bq-room="one" ref={box} data-beat-quest-mirror-body={ok ? id : bad ? 'bad' : 'wait'}><BeatQuestBody m={ok ? target : home} wear="keep" firm size={BEAT_QUEST_MIRROR_PX} /></div>{bad ? <p className="nt" role="alert" data-beat-quest-mirror-bad>絵を読み込めませんでした</p> : null}</>;
};
// 姿と比べ。now・next は { m, uid, cap }。why 変わらないわけ・score 総合力の差・msg 先に読む言葉(失う技・だれから外すか)・tail 強くなるか弱くなるかの一言(総合力の下。中身の欄に置くと、効果の多い品で切れる)・ahead 先に焼く姿
const BeatQuestMirror = ({ bg, now, next, why, hid, score, msg, tail = null, ahead, label = '替えた後', ...rest }) => {
  const [back, setBack] = React.useState(false), note = why || (hid ? 'ふだんは見せない部位' : ''), info = React.useRef(null);
  React.useEffect(() => { setBack(false); if (info.current) info.current.scrollTop = 0; }, [next.uid]);
  const cap = (q, name, tone) => <div className={`cp ${tone}`}><i>{name}</i>{q.cap}</div>;
  return (<section className="bqmr" data-beat-quest-mirror {...rest}><ViewCss>{BEAT_QUEST_MIRROR_CSS}</ViewCss>
    <div className="st"><img className="bg" src={bg} alt="" draggable={false} /><BeatQuestMirrorBody home={now.m} target={back ? now.m : next.m} id={back ? 'now' : next.uid} ahead={ahead} />{back ? <em>今の姿</em> : note ? <p className="nt" data-beat-quest-mirror-why>{jaWrap(note)}</p> : null}</div>
    <div className="as">{score}{tail}<SegSwitch data-beat-quest-mirror-back items={[{ id: 'now', label: '今の姿' }, { id: 'next', label }]} value={back ? 'now' : 'next'} onChange={(v) => setBack(v === 'now')} /></div>
    <div className="inf" ref={(el) => { info.current = el; beatQuestMoreRef(el); }} data-beat-quest-mirror-info>{msg}<div className="two">{cap(now, '今', 'now')}{cap(next, label, 'nx')}</div></div>
  </section>);
};
const BEAT_QUEST_MIRROR_CSS = `
.bqmr{flex:1 1 0;min-height:0;display:grid;grid-template:"st as" minmax(0,1fr) "inf inf" 104px / minmax(0,1fr) 116px;gap:3px 6px;color:#302214;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch;padding:5px 6px}.bqmr[data-arm="1"]{grid-template-rows:minmax(0,1fr) 122px}
.bqmr .st{grid-area:st;position:relative;min-width:0;min-height:0;overflow:hidden;border:1px solid #826441;background:#2c241b}
.bqmr .st>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:64% 30%;filter:brightness(.74)}
.bqmr .fg{position:absolute;inset:0 0 3%;container-type:size;display:flex;align-items:flex-end;justify-content:center}
.bqmr .fg img{--s:min(100cqh,100cqw);flex:none;width:var(--s);height:var(--s);max-width:none;max-height:none;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 4px 4px #04060c99)}
.bqmr .fg[data-beat-quest-mirror-body=wait]::after{content:'着替え中…';position:absolute;right:6px;bottom:2px;padding:0 6px;font-size:11px;line-height:17px;font-weight:900;color:#fff4de;background:#1d1712cc;animation:bqmrWait .15s .25s both}@keyframes bqmrWait{from{opacity:0}}
.bqmr .st>em{position:absolute;left:0;top:0;padding:0 8px;font-size:12px;line-height:19px;font-weight:900;font-style:normal;color:#fff4de;background:#4b3521}
.bqmr .nt{position:absolute;left:0;right:0;bottom:0;margin:0;padding:2px 4px;text-align:center;font-size:11px;line-height:15px;font-weight:900;color:#fff4de;background:#1d1712e0}
.bqmr .as{-webkit-text-size-adjust:100%;text-size-adjust:100%;grid-area:as;min-width:0;min-height:0;display:flex;flex-direction:column;justify-content:space-between;gap:4px}
.bqmr .vd{display:flex;flex-wrap:wrap;gap:0 6px;font-size:11px;line-height:15px;white-space:nowrap}.bqmr .vd .mo{display:contents}
/* 総合力は2段(上 … 今の数 → / 下 … 替えた後の数と差)。4けた・5けたでも116pxの欄からはみ出さず、下のボタンを押し下げない(社長 r1226-918) */
.bqmr .vd .bqk-score{flex:0 0 100%;min-width:0;display:flex;flex-wrap:wrap;align-items:baseline;gap:0 4px;line-height:18px}.bqmr .vd .bqk-score i{flex:1 0 22px}.bqmr .vd .bqk-score s{font-size:13px}.bqmr .vd .bqk-score b{font-size:20px;line-height:22px}.bqmr .vd .bqk-score .bqk-d{font-size:15px;line-height:22px}.bqmr :is(.vd,.vd .bqk-score) .bqk-d.up{color:#1c6b34}.bqmr :is(.vd,.vd .bqk-score) .bqk-d.dn{color:#a32a1a}
.bqmr .as>.why{margin:0 0 auto;font-size:12px;line-height:15px;font-weight:900;color:#5a2a12;letter-spacing:-.02em}
.bqmr .as .mhg-seg{flex:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}.bqmr .as .mhg-seg button{min-width:0;min-height:44px;padding:0 1px;font-size:11px;letter-spacing:-.04em;white-space:nowrap}
.bqmr .inf{grid-area:inf;min-height:0;overflow-y:auto;overscroll-behavior:contain;border-top:1px solid #b79a6c}
.bqmr .inf[data-more]::after{content:'▼ 下に続き';position:sticky;bottom:0;display:block;width:max-content;margin:-17px 0 0 auto;padding:0 8px;background:#44392b;color:#fff0ce;font-size:10px;font-weight:900;line-height:17px;pointer-events:none}
.bqmr .inf p{margin:0;font-size:12px;line-height:16px;font-weight:900;color:#5a2a12}.bqmr .inf p.msg{color:#8c3020}
.bqmr .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 8px;padding-top:2px}
.bqmr .cp{min-width:0;font-size:11px;line-height:15px;font-weight:800;word-break:keep-all;overflow-wrap:anywhere}.bqmr .cp i{font-style:normal}.bqmr .cp>i{float:left;margin:1px 5px 0 0;padding:0 5px;font-size:10px;line-height:15px;color:#fff4de;background:#6b5233}.bqmr .cp.nx>i{background:#b3261e}
.bqmr .cp b.nm{display:block;font-size:13px;line-height:17px;font-weight:900}.bqmr .cp .fl{display:flex;flex-wrap:wrap;gap:0 8px}.bqmr .cp .fl>span{max-width:100%}
.bqgb[data-pick="1"] .bqgb-strip figcaption{-webkit-text-size-adjust:100%;text-size-adjust:100%}.mhqg.bqgb[data-pick="1"] .bqgb-c[data-beat-quest-arm-candidate] .say{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;white-space:normal}
.bqgb[data-pick="1"]>main>.bqgb-list{flex:none;height:244px;padding-top:9px;scroll-padding:9px 0}.mhqg.bqgb[data-pick="1"] .bqgb-list{gap:6px}
.mhqg.bqgb[data-pick="1"] .bqgb-c{min-height:68px;padding:4px 8px 4px 5px}.mhqg.bqgb[data-pick="1"] .bqgb-c .sts{display:none}.mhqg.bqgb[data-pick="1"] .bqgb-c :is(.say,.tn b,.bqk-pw){white-space:nowrap}.mhqg.bqgb[data-pick="1"] .bqgb-c .say *{white-space:inherit}.mhqg.bqgb[data-pick="1"] .bqgb-c .say{overflow:hidden;text-overflow:ellipsis}.mhqg.bqgb[data-pick="1"] .bqgb-c .tn{flex-wrap:nowrap;white-space:nowrap;overflow:hidden}.mhqg.bqgb[data-pick="1"] .bqgb-c .tn>*{flex:none}.mhqg.bqgb[data-pick="1"] .bqgb-c .bqk-pw .rk{display:none}
/* 総合力の下に空きが無い、背の低い画面(縦は812まで・横): 強くなるか弱くなるかの一言は、姿の絵の上の帯に出す。ほかの字を押し下げない */
@media(orientation:portrait) and (max-height:812px),(orientation:landscape) and (max-height:480px){.bqmr{position:relative}.bqmr .as>.why{position:absolute;z-index:1;left:7px;top:6px;width:calc(100% - 136px);margin:0;padding:1px 4px;box-sizing:border-box;text-align:center;font-size:11px;line-height:15px;color:#fff4de;background:#1d1712e0}.bqmr .st>em{top:17px}.bqmr .fg{top:17px}.bqmr .vd .mo>span:nth-child(n+4){display:none}/* 変わる能力は3つまで(4つ目は下の中身で読める) */}
@media(orientation:portrait) and (min-height:701px) and (max-height:812px){.bqgb[data-pick="1"]>main>.bqgb-list{height:226px}}
@media(orientation:portrait) and (max-height:700px){.bqmr .as>.why{left:6px;top:4px;width:calc(100% - 130px)}.bqgb[data-pick="1"] .mhqg-who{display:none}.bqgb[data-pick="1"]>main>.bqgb-list{height:172px;padding-top:8px;scroll-padding:8px 0}.mhqg.bqgb[data-pick="1"] .bqgb-list{gap:4px}.mhqg.bqgb[data-pick="1"] .bqgb-c{min-height:50px;padding:2px 6px 2px 3px}.mhqg.bqgb[data-pick="1"] .bqgb-c.bqgb-c>.ic{width:42px;height:42px}.mhqg.bqgb.bqgb[data-pick="1"] .bqgb-c[data-beat-quest-arm-candidate] .say{display:none}.bqgb[data-pick="1"] .bqgb-c:has(>.rec) .ds>span{visibility:hidden}
 .bqmr,.bqmr[data-arm="1"]{grid-template-rows:minmax(0,1fr) clamp(68px,calc(68px + (var(--mh-vh) - 568px) * .6),112px);grid-template-columns:minmax(0,1fr) 112px;padding:3px 5px}.bqmr .vd{line-height:13px;letter-spacing:-.03em;gap:0 4px}.bqmr .vd .bqk-score,.bqmr .vd .bqk-score *{line-height:16px}.bqmr .vd .bqk-score s{font-size:12px}.bqmr .vd .bqk-score .bqk-d{font-size:14px}.bqmr .vd .bqk-score b{font-size:17px}.bqmr .inf p{font-size:11px;line-height:15px}.bqmr .cp b.nm{font-size:12px;line-height:16px;letter-spacing:-.03em}.bqmr .cp>i{margin-right:3px;padding:0 3px}}
@media(orientation:landscape) and (max-height:480px){.bqmr .as>.why{left:6px;top:4px;width:calc((100% - 18px) * 1.15 / 2.15)}.bqgb[data-pick="1"]>main>.bqmr{grid-column:1;grid-row:2}.bqgb[data-pick="1"]>main>.bqgb-list{height:auto}.bqmr,.bqmr[data-arm="1"]{grid-template:"st inf" minmax(0,1fr) "st as" auto / minmax(0,1.15fr) minmax(0,1fr);padding:3px 5px}.bqmr .inf{border-top:0}.bqmr .inf p{font-size:11px;line-height:15px}.bqmr .two{grid-template-columns:minmax(0,1fr);gap:3px}.bqmr .cp.nx{order:-1}
 .bqmr .vd{display:flex;flex-wrap:wrap;gap:0 8px;line-height:18px}.bqmr .vd .bqk-score{flex:0 1 auto;display:inline-flex;flex-wrap:wrap;gap:0 5px}.bqmr .vd .bqk-score i{flex:none}.bqmr .vd .bqk-score b{font-size:17px}}`;
