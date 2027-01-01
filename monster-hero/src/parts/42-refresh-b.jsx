// 全画面の一新 B組: ミッション・ギフト・ログインボーナスの一覧・持ち物・プロフィール・思い出・フレンド(2026-12-22)。素材の部品は 42-refresh-stone.jsx、品物の絵の出し口は 42-refresh-b-items.jsx。
// ・主役は「もらえる物」と「その人」。もらえる物は円い石の台に載せて並べ、字の札だけの行を作らない
// ・画面の並べ方は各画面の Refresh〜 の部品(印が入の時だけ)。見た目の決まりはここだけに書く
// ・小さい字と数は、いつも磨いた面(RF_POLISH)の上。石の模様の上には、題とボタンの字だけ
// 出す大きさ(画面の大きさ × 端末の細かさ・3倍まで)に縮めた写しを作って出す。元の絵は展開したまま持たない。同じ絵・同じ大きさは1枚を使い回す
// ・canvas のまま置くと1枚ごとに画面の層が増えるので、写しは <img> で出す
// ・もともと小さい絵・縮められない時は、元の絵のまま出す
const RFB_SMALL = new Map();
const rfbSmall = (src, px) => {
  const goal = Math.max(1, Math.round(px * Math.min(3, Math.max(1, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)))), key = `${goal}|${src}`, fit = faceFitOf(src, faceFitSmall(px)); // 助手の顔は頭の大きさと位置をそろえて写す
  let hit = RFB_SMALL.get(key);
  if (hit) return hit;
  hit = { url: '', wait: null };
  hit.wait = new Promise((resolve) => {
    const done = (url) => { hit.url = url; resolve(url); };
    if (typeof Image === 'undefined') { done(src); return; }
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      const w = image.naturalWidth, h = image.naturalHeight, scale = goal / Math.max(1, h);
      if (!fit && !(scale < 0.85)) { done(src); return; }
      const canvas = document.createElement('canvas');
      canvas.width = fit ? faceFitSide(image, goal, fit) : Math.max(1, Math.round(w * scale)); canvas.height = fit ? canvas.width : Math.max(1, Math.round(h * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) { done(src); return; }
      ctx.imageSmoothingQuality = 'high'; if (fit) faceFitDraw(ctx, image, canvas.width, fit); else ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      try { canvas.toBlob((blob) => { canvas.width = canvas.height = 1; done(blob ? URL.createObjectURL(blob) : src); }, 'image/webp', 0.94); } catch (_) { done(src); }
    };
    image.onerror = () => { RFB_SMALL.delete(key); done(src); };
    image.src = src;
  });
  RFB_SMALL.set(key, hit);
  return hit;
};
const useRfbSmall = (src, px) => {
  const [url, setUrl] = useState(() => (src ? rfbSmall(src, px).url : ''));
  useEffect(() => { let live = true; if (!src) { setUrl(''); return undefined; } const hit = rfbSmall(src, px); setUrl(hit.url); if (!hit.url) hit.wait.then((x) => { if (live) setUrl(x); }); return () => { live = false; }; }, [src, px]);
  return url;
};
const RfbArt = ({ src, maxHeight = 120, className = '' }) => { const url = useRfbSmall(src, maxHeight); return url ? <img className={className} src={url} alt="" draggable={false} style={monsterArtStyle(src, undefined, className)}/> : null; }; // 体の真ん中は元の絵の道で引く(縮めた写しの道では引けない)
// 助手の顔(AssistantFace と同じ形。小さい写しで出す)・プロフィールの丸い絵(ProfileAvatar へ小さい写しを渡す)
const RfbFace = ({ who, size, expression = 'happy' }) => <span className="rfb-aface" data-face-bg={who.imagePrefix} style={{ width: size, height: size, borderColor: who.accent }} aria-hidden="true"><RfbArt src={assistantFaceSrc(who, expression)} maxHeight={size}/></span>;
const RfbAvatar = ({ src, px, ...rest }) => { const url = useRfbSmall(src, px); return src && !url ? <span className={rest.className}/> : <ProfileAvatar src={url || src} faceGround={(faceFitOf(src) || {}).ground} {...rest}/>; };
// 受け取りの石の札(44-reward-fx.jsx)が出ている間は true。消えかけの札と、後ろの字が重ならないようにする
const useRewardCardShowing = () => {
  const read = () => typeof REWARD_FX_STORE !== 'undefined' && !!REWARD_FX_STORE.card;
  const [on, setOn] = useState(read);
  useEffect(() => { if (typeof REWARD_FX_STORE === 'undefined') return undefined; const fn = () => setOn(read()); fn(); REWARD_FX_STORE.listeners.add(fn); return () => { REWARD_FX_STORE.listeners.delete(fn); }; }, []);
  return on;
};
const RFB_MARK_CARD = '<path d="M8.500 3.500 20 2v17L8.500 20.500Z"/><path class="k" d="m10.800 6 7-.9v11.800l-7 .9Z"/><path class="s" d="M5.500 5.500v14.200"/>';
const RfbMark = ({ id, size = 16 }) => (id === 'card' ? <svg className="mh-mark" width={size} height={size} viewBox="0 0 24 24" style={{ color: '#ffd96a' }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: RFB_MARK_CARD }}/> : <GameMark id={id} size={size}/>);
// 遊びの印の絵文字(⚔️🎵🃏🏡🤝)を、同じ意味の印に替える。「または」などの字は残す
const RFB_TAG_MARKS = Object.freeze({ '⚔': 'attack', '🎵': 'note', '🃏': 'card', '🏡': 'home', '🤝': 'friend' });
const RfbTagMarks = ({ tag }) => <span className="rfb-tag" data-mission-tag>{[...String(tag || '').replace(/\uFE0F/g, '')].reduce((out, c) => { const last = out.length - 1; if (RFB_TAG_MARKS[c]) out.push({ id: RFB_TAG_MARKS[c] }); else if (last >= 0 && out[last].text != null) out[last].text += c; else out.push({ text: c }); return out; }, []).map((x, i) => (x.id ? <RfbMark key={i} id={x.id} size={15}/> : x.text.trim() ? <i key={i}>{x.text.trim()}</i> : null))}</span>;
// 場所の絵の舞台(ミッション・ギフト・持ち物の頭)。絵の上の字は、左の磨いた面にだけ置く
const RfbStage = ({ scene, pos = '50% 50%', who, whoStyle, className = '', children, ...rest }) => (
  <div {...rest} className={`rfb-stage ${className}`}>
    <img className="bg" src={scene} alt="" draggable={false} style={{ objectPosition: pos }}/>
    {who && <img className="who" src={who} alt="" draggable={false} style={whoStyle}/>}
    <div className="in">{children}</div>
  </div>
);

// 思い出の写真1枚: そのお話の最初の場面と、出てくる助手の顔。場面の絵は小さい写し(images/small-art)がある物だけ使い、無ければ石の台紙。まだ見ていないお話は鍵だけ
const RfbStoryPhoto = ({ event, max = 3 }) => {
  const view = useMemo(() => {
    const steps = event && Array.isArray(event.script) ? event.script : [], names = [...new Set(steps.map((x) => x && x.who).filter(Boolean))];
    const small = steps.map((x) => x && x.bg).filter(Boolean).flatMap((bg) => ['jpg', 'webp'].map((x) => `images/story-bg/${bg}.${x}`)).map((a) => [a, mhSmallArt(a)]).find(([a, b]) => a !== b);
    return { bg: event && typeof event.photo === 'string' ? event.photo : small ? small[1] : '', cast: names.map(assistantById).filter(Boolean).slice(0, max) };
  }, [event, max]);
  return <span className={`rfb-photo${event ? '' : ' none'}`} aria-hidden="true">{event ? <>{view.bg && <img className="bg" src={view.bg} alt="" loading="lazy" decoding="async" draggable={false}/>}<span>{view.cast.map((w) => <RfbFace key={w.id} who={w} size={30}/>)}</span></> : <GameMark id="lock" size={24}/>}</span>;
};
const refreshBCss = () => `
/* ---- 品物の絵と台(紋の無い丸い台。円盤石ではない) ---- */
.rfb-aface{display:flex;flex:none;overflow:hidden;border:2px solid;border-radius:14px;background:#0a0f0dcc}.rfb-aface>img{width:100%;height:100%;object-fit:cover}
.rfb-item{position:relative;display:inline-flex;flex:none;align-items:center;justify-content:center;line-height:1}.rfb-item>.art{position:absolute;left:-9%;top:-15%;width:118%;height:118%;max-width:none;object-fit:contain}
.rfb-reward{display:flex;min-width:0;flex-direction:column;align-items:center;text-align:center}
.rfb-disc{display:flex;width:var(--d,58px);height:var(--d,58px);flex:none;align-items:center;justify-content:center;border:3px solid transparent;border-radius:50%;background:radial-gradient(circle at 50% 42%,#5f8576 0,#22382f 62%,#0f1b17 100%) padding-box,linear-gradient(160deg,#c9d6cd,#6f857a 40%,#33453d 60%,#9db0a5) border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #1a2621,0 6px 6px #0008}
.rfb-disc>*{filter:drop-shadow(0 2px 1px #0009)}.rfb-disc>.rfb-frame{width:86%;height:86%}
.rfb-count{position:relative;z-index:1;margin-top:-9px;padding:0 6px;border-radius:6px;background:#0b1512;box-shadow:0 0 0 1px #0a0d0c,0 0 0 2px #e0ad45;color:#ffd96a;font-size:12px;line-height:16px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
.rfb-count.long{margin-inline:-6px;padding:0 3px;font-size:10px;letter-spacing:-.04em}
.rfb-rname{display:block;margin-top:4px;color:#e9dfc4;font-size:10px;font-weight:700;line-height:12px}:is(.rfb-quest .rfb-rname,.rfb-gift .rfb-rname.wide){margin-inline:-2px}
/* ---- 舞台 ---- */
.rfb-stage{position:relative;flex:none;width:calc(100% - 12px);max-width:28rem;margin:4px auto 14px;border-radius:9px;box-shadow:0 0 0 2px #e0ad45,0 0 0 6px #6f857a,0 0 0 7.5px #0a0d0c,0 10px 12px 4px #0008;background:#0e1f19}
.rfb-stage>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:9px}
.rfb-stage>.who{position:absolute;right:0;bottom:0;width:auto;height:103%;max-width:none;pointer-events:none;filter:drop-shadow(0 4px 3px #000a)}
.rfb-stage>.in{position:relative;display:flex;min-height:116px;width:68%;flex-direction:column;justify-content:center;gap:6px;padding:7px 4px 7px 10px;border-radius:9px 0 0 9px;background:linear-gradient(90deg,#0a1512f2 0,#0a1512d9 72%,#0a151200)}
.rfb-stage .rfb-big{display:flex;align-items:baseline;gap:5px;color:#e9dfc4;font-size:12px;font-weight:900;white-space:nowrap}.rfb-stage .rfb-big b{color:#ffd96a;font-size:27px;line-height:1;font-variant-numeric:tabular-nums;text-shadow:0 2px 2px #000}
.rfb-stage .rfb-note{color:#cdd8cb;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
${RF_H} .rfb-stage .mhg-plate.mhg-plate{width:calc(100% - 6px);min-height:46px;margin:0 3px 6px;padding-inline:6px;font-size:15px;white-space:nowrap}${RF_H} .rfb-stage .mhg-plate.thin.thin{min-height:44px;margin-bottom:3px;font-size:13px}
/* 達成の石: 1つの丸 = ミッション1つ */
.rfb-dots{display:flex;flex-wrap:wrap;gap:4px}.rfb-dots>i{display:flex;width:18px;height:18px;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle at 40% 32%,#4a5a53,#1a2621);box-shadow:inset 0 1px 2px #000,0 0 0 1px #5d7168}.rfb-dots>i.on{background:radial-gradient(circle at 40% 30%,#fff3c0,#e0ad45 55%,#8a5a18);box-shadow:0 0 0 1px #0a0d0c}.rfb-dots>i.last{width:22px;height:22px;margin:-2px 0}
/* ---- ミッションの札: 左にもらえる物、右にやること ---- */
.rfb-list{display:flex;width:100%;max-width:28rem;margin-inline:auto;flex-direction:column;gap:10px;padding:3px 3px 18px}
.rfb-quest{position:relative;display:grid;grid-template-columns:74px minmax(0,1fr);column-gap:10px;align-items:center;padding:9px 11px 9px 8px;border:3px solid transparent;border-radius:14px;background:linear-gradient(#14241e,#0f1b17) padding-box,linear-gradient(180deg,#ffffff40,#0000 40%,#0005) border-box,var(--rf-st) 0 0/240px border-box,linear-gradient(#6f877b,#6f877b) border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,0 8px 9px #0008}
.rfb-quest h3{color:#fff6dc;font-size:14px;font-weight:900;line-height:1.3}.rfb-quest p.rfb-newyear{color:#ffb4a8;font-weight:900}.rfb-quest p{margin-top:2px;color:#cdd8cb;font-size:11px;font-weight:700;line-height:1.4}
.rfb-quest .rfb-goal{display:flex;align-items:center;gap:8px;margin-top:6px}
.rfb-quest.multi{grid-template-columns:minmax(0,1fr)}.rfb-quest.multi>.rfb-gets{order:2;display:grid;grid-template-columns:repeat(auto-fit,minmax(64px,1fr));gap:4px;margin-top:8px;padding:7px 2px 5px;border-radius:9px;background:#080f0d99;box-shadow:inset 0 1px 3px #000}.rfb-quest.multi .rfb-disc{--d:48px}
.rfb-quest[data-mission-state="ready"]{background:linear-gradient(90deg,#4d3a12,#2a2210 60%,#1d1a0f) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #5a3d12,0 9px 10px #0008}
.rfb-quest[data-mission-state="ready"] .rfb-disc{background:radial-gradient(circle at 50% 42%,#fff2b8 0,#d99c2e 48%,#5e3c0c 100%) padding-box,${RF_GOLD}}
.rfb-quest[data-mission-state="ready"] p{color:#eadcb8}
.rfb-quest[data-mission-state="sent"]{padding-block:6px;background:#121c18;border-color:transparent;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3b4a43}.rfb-quest[data-mission-state="sent"] .rfb-disc{--d:44px;filter:grayscale(.75) brightness(.7)}.rfb-quest[data-mission-state="sent"] :is(h3,p){color:#93a299}.rfb-quest[data-mission-state="sent"] .rfb-rname{color:#93a299}
.rfb-quest[data-mission-state="sent"].multi>.rfb-gets{display:none}
.rfb-done.ready{color:#ffe9a0;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}
${RF_H} .rfb-quest .mhg-plate.mhg-plate{width:auto;min-width:112px;min-height:44px;margin:0 2px 5px auto;padding-inline:14px;font-size:15px}
/* 「行く ▶」(52-mission-go.jsx)。金の「受け取る」より静かな薄い板。横の低い画面でもゲージの右に置く(切り欠きで狭くなって入らない時だけ、下の段へ折れる) */
${RF_H} .rfb-quest .rfb-goal .mhg-plate.mhg-plate.thin{width:auto;min-width:72px;min-height:44px;margin:0 0 2px auto;padding-inline:8px;font-size:13px}.rfb-quest .rfb-goal>.rfb-gauge{min-width:58px;white-space:nowrap}.rfb-golock{flex:none;max-width:60%;color:#cdd8cb;font-size:11px;font-weight:700;line-height:1.3;word-break:auto-phrase}
.rfb-done{display:inline-flex;align-items:center;gap:5px;min-height:24px;padding:0;color:#a9d8b4;font-size:11px;font-weight:900}
/* 進み: 溝の中に数を彫る */
.rfb-gauge{position:relative;isolation:isolate;display:flex;flex:1;min-width:0;height:18px;align-items:center;justify-content:center;border-radius:6px;background:#070d0b;box-shadow:inset 0 1px 3px #000,0 0 0 1px #5d7168;overflow:hidden;color:#fff;font-size:12px;font-weight:900;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000,0 0 2px #000}
.rfb-gauge::before{content:"";position:absolute;z-index:-1;inset:1px auto 1px 1px;width:calc(var(--v)*(100% - 2px));border-radius:5px;background:linear-gradient(#8ed4b4 0 42%,#3f8f70 42%)}
.rfb-quest[data-mission-state="ready"] .rfb-gauge::before{background:linear-gradient(#ffe48a 0 42%,#e0a32a 42%)}
.rfb-tag{display:inline-flex;vertical-align:-3px;align-items:center;gap:2px;margin-right:5px;color:#e9dfc4;font-size:10px}.rfb-tag i{font-style:normal}
/* ---- ギフト: 届いた荷物。題・期限・受け取るを1段に、中身の台はその下(1つだけの荷物は、題の段の左に台を置いて1段で終わる) ---- */
.rfb-gift{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;border:3px solid transparent;border-radius:14px;background:linear-gradient(#17271f,#0f1b17) padding-box,linear-gradient(180deg,#ffffff40,#0000 40%,#0005) border-box,var(--rf-st) 0 0/240px border-box,linear-gradient(#6f877b,#6f877b) border-box;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,0 8px 9px #0008}
.rfb-gift>header{min-width:0;align-self:center;padding:3px 4px 2px 7px}.rfb-gift>header>h3{color:#fff6dc;font-size:14px;font-weight:900;line-height:1.3}
.rfb-gift>header>small>em{display:inline-block;margin-right:7px;padding:0 8px 0 6px;border-radius:4px 8px 8px 4px;background:#a83226;color:#fff;font-size:11px;font-style:normal;font-weight:900;line-height:16px;box-shadow:0 0 0 1px #0a0d0c,0 2px 0 #5d150d;white-space:nowrap}
.rfb-gift>header>small{display:block;color:#a9b8ad;font-size:10px;font-weight:700;line-height:1.4;font-variant-numeric:tabular-nums}
.rfb-gift .soon{display:inline-block;margin-left:6px;padding:0 7px;border-radius:6px;background:#b23a2a;color:#fff;font-size:11px;font-weight:900;line-height:17px;white-space:nowrap}
.rfb-gift>.act{grid-column:2;grid-row:1;align-self:center;padding:0 6px 0 0}
${RF_H} .rfb-gift .mhg-plate.mhg-plate{min-width:92px;min-height:44px;margin:1px 2px 4px;padding-inline:8px;font-size:14px}
.rfb-gift .gets{display:grid;grid-column:1/-1;grid-row:2;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:2px 0;padding:3px 3px 3px;border-top:1px solid #e0ad4540}.rfb-gift .rfb-disc{--d:40px}.rfb-gift .gets .rfb-count{margin-top:-10px;padding:0 5px;font-size:11px;line-height:12px}.rfb-gift .gets .rfb-count.long{padding:0 2px;font-size:10px}.rfb-gift:not(.one) .rfb-disc>*{margin-top:-7px}.rfb-gift .rfb-rname{margin-top:2px;letter-spacing:-.04em;line-height:10.5px}.rfb-days .rfb-rname{letter-spacing:-.06em}
.rfb-gift.one{grid-template-columns:60px minmax(0,1fr) auto}.rfb-gift.one .gets{display:contents}.rfb-gift.one .rfb-reward{display:contents}.rfb-gift.one .rfb-disc{--d:46px;grid-column:1;grid-row:1/3;align-self:center;justify-self:center;margin:3px 0 5px 4px}.rfb-gift.one>header{grid-column:2;grid-row:1;padding-bottom:0}.rfb-gift.one>.act{grid-column:3;grid-row:1/3}.rfb-gift.one .rfb-what{grid-column:2;grid-row:2;padding:0 4px 3px 7px}
.rfb-what{text-align:left;color:#e9dfc4;font-size:12px;font-weight:700;line-height:1.3}.rfb-what>b{margin-left:5px;color:#ffd96a;font-size:16px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
.rfb-gift.old{background:#121c18;border-color:transparent;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3b4a43}.rfb-gift.old>header>small>em{background:#3a4741;box-shadow:none}.rfb-gift.old .rfb-disc{filter:grayscale(.6) brightness(.8)}
/* 字が大きく出る端末(2026-12-27): 名前が枠に入らない時だけ、1段に並べる数を1つ減らす(字がふつうの時は今までと同じ数。320 幅 4・ふつう 5・折りたたみ 6) */
@media(orientation:portrait){.rfb-gift .gets{display:flex;flex-wrap:wrap}.rfb-gift .gets>.rfb-reward{flex:0 0 calc(100%/6);min-width:auto}.rfb-gift:not(.one) .rfb-reward::before{content:"チケット・序";height:0;padding:0 2px;overflow:hidden;visibility:hidden;font-size:10px;font-weight:700;letter-spacing:-.04em;white-space:nowrap}}@media(orientation:portrait) and (max-width:421px){.rfb-gift .gets>.rfb-reward{flex-basis:20%}}@media(orientation:portrait) and (max-width:359px){.rfb-gift .gets>.rfb-reward{flex-basis:25%}}
/* 頭は1段: 2つのボタンを横に並べ、ゴーレムは右から見送る */
.rfb-stage.slim{margin-block:0 9px}[data-rfb="gift"] .rfb-list{gap:6px;padding-top:1px}.rfb-stage.slim>.in{min-height:56px;width:80%;flex-direction:row;align-items:center;justify-content:flex-start;gap:6px;padding:4px 0 2px 7px}.rfb-stage.slim>.who{height:122%;right:-3%}
${RF_H} .rfb-stage.slim .mhg-plate.mhg-plate{width:auto;flex:1.25;min-height:44px;margin:0 2px 5px;padding-inline:3px;font-size:14px;letter-spacing:-.03em}${RF_H} .rfb-stage.slim .mhg-plate.thin.thin{flex:1;min-height:44px;font-size:12px;white-space:normal;word-break:keep-all}
/* ---- ログインボーナス: 石の道を1日ずつ ---- */
.rfb-days{position:relative;display:flex;flex-direction:column;gap:2px;padding:4px 3px 5px}
.rfb-days>div{position:relative;display:grid;grid-template-columns:46px minmax(0,1fr);gap:9px;align-items:center;min-height:52px;padding:2px 8px 2px 4px;border-radius:12px}
.rfb-days>div:not(:last-child)::before{content:"";position:absolute;left:25px;top:44px;bottom:-14px;width:4px;background:repeating-linear-gradient(#7c9187 0 4px,#0000 4px 8px)}
.rfb-day{position:relative;display:flex;width:44px;height:44px;align-items:center;justify-content:center;border:2px solid transparent;border-radius:50%;background:${rfStone('#48645a', 30, 10, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #1a2621;color:#fff6dc;font-size:20px;font-weight:900;${RF_CARVE}}
/* 実際の字と同じ大きさで「チケット・序」の6字、区切りを決めた品は「重トレーニング」の7字を確保する。
   文字を拡大して1段に並ばないときだけ次の段へ。4つの日は2つずつの組を保つ。 */
.rfb-days .gets{display:flex;flex-wrap:wrap;gap:2px}.rfb-days .gets>.rfb-reward{flex:1 1 0}
.rfb-days .four>span{display:grid;flex:1 1 40%;grid-template-columns:1fr 1fr;gap:2px}
.rfb-days .rfb-reward{min-width:auto}.rfb-days .rfb-reward::before{content:"チケット・序";height:0;overflow:hidden;visibility:hidden;font-size:10px;font-weight:700;letter-spacing:-.06em;white-space:nowrap}
.rfb-days .rfb-reward:has(>.rfb-rname.wide)::before{content:"重トレーニング"}
.rfb-days .rfb-disc{width:auto;height:auto;border:0;background:none;box-shadow:none}.rfb-days .rfb-count{margin-top:-7px;font-size:11px;line-height:14px;box-shadow:0 0 0 1px #5d7168}.rfb-days .rfb-rname{margin-top:2px;line-height:11px}
.rfb-days>[data-login-bonus-phase="today"]{border:3px solid transparent;padding:3px 6px 3px 1px;background:linear-gradient(90deg,#5a4212,#2a2210) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c}
@media(max-width:359px){.rfb-days>div{column-gap:4px;padding-right:4px}.rfb-days>[data-login-bonus-phase="today"]{padding-right:2px}}
.rfb-days>[data-login-bonus-phase="today"] .rfb-day{color:#2f1b02;background:${rfStone('#eab94c', 20, 70)};text-shadow:0 1px 0 #fff7}
.rfb-days>[data-login-bonus-phase="done"] .gets{filter:grayscale(.8) brightness(.7)}.rfb-days>[data-login-bonus-phase="done"] .rfb-day{background:#1a2723;color:#6d7f75;text-shadow:none;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
.rfb-day>em{position:absolute;left:50%;bottom:-7px;transform:translateX(-50%);padding:0 5px;border-radius:5px;background:#b23a2a;color:#fff;font-size:10px;font-style:normal;line-height:14px;text-shadow:none;white-space:nowrap;box-shadow:0 0 0 1px #0a0d0c}
.rfb-day>.mh-mark{position:absolute;right:-7px;bottom:-5px}
.rfb-daybox{max-height:58vh;overflow-y:auto}
/* ログインボーナスの窓(起動時と、ギフトから開く一覧): 窓を画面の高さに収め、縮んで送れるのは7日の一覧だけ。下のボタンはいつも見える(2026-12-24 背の低い画面で「閉じる」が画面の下に隠れていた) */
${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox){display:flex;flex-direction:column;max-height:calc(var(--mh-vh) - 40px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px))}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>*{flex:none}
${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>[data-login-bonus-days]{display:flex;min-height:0;flex:0 1 auto;flex-direction:column}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>[data-login-bonus-days]>*{flex:none}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>[data-login-bonus-days]>.rfb-daybox{min-height:0;flex:0 1 auto;overscroll-behavior:contain}
/* 背の低い横: 左に題・もらった物・ボタン、右に7日の一覧 */
@media(orientation:landscape) and (max-height:500px){${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox){display:grid;max-width:min(720px,100%);grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);grid-template-rows:auto minmax(0,1fr) auto;column-gap:14px;height:calc(var(--mh-vh) - 24px - env(safe-area-inset-bottom,0px));max-height:none;padding:12px!important}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>*{grid-column:1;min-height:0;margin:0!important}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>:first-child{grid-row:1;border-radius:10px!important;padding:6px 10px!important}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>:nth-child(2):not([data-login-bonus-days]){grid-row:2;align-self:start;max-height:100%;margin-top:8px!important;overflow-y:auto}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>:last-child{grid-row:3;margin-top:8px!important}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>[data-login-bonus-days]{grid-column:2;grid-row:1/-1}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox)>[data-login-bonus-days]>.rfb-daybox{max-height:none}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox) .rfb-daybox>.rfb-days.rfb-days{display:flex!important;flex-direction:column}${RF_H} :is([data-login-bonus-popup],[data-login-bonus-list]):has(.rfb-daybox) .mhg-plate.mhg-plate{padding-inline:4px;font-size:13px}}
/* 背の低い縦: もらった物の行を詰めて、7日の一覧の高さを残す */
@media(orientation:portrait) and (max-height:620px){${RF_H} [data-login-bonus-popup]:has(.rfb-daybox)>:nth-child(2){margin-bottom:6px}${RF_H} [data-login-bonus-popup]:has(.rfb-daybox)>:nth-child(2)>*{min-height:35px;margin-top:3px!important;padding-block:0}${RF_H} [data-login-bonus-popup]:has(.rfb-daybox)>:nth-child(2)>*>span:first-child{zoom:.78}}
${RF_H} [data-login-bonus-list]{border:3px solid transparent;border-radius:16px;background:linear-gradient(#14231eE0,#101c18E0) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H} [data-login-bonus-list]>div:first-child{border-radius:12px 12px 0 0;border-bottom:2px solid #e0ad45;background:${rfStone('#2f5247', 60, 0, '#0000')}}
/* ---- 持ち物: 使う場所ごとの棚 ---- */
.rfb-shelf{width:100%;max-width:46rem;margin:0 auto 14px}
.rfb-shelf>h3{display:flex;align-items:center;gap:7px;min-height:32px;margin:0 2px 8px;padding:2px 10px;border:2px solid transparent;border-radius:9px;background:${rfStone('#33564a', 60, 0, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c;color:#fff6dc;font-size:13px;font-weight:900;${RF_CARVE}}
.rfb-shelf>.goods{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 0}
.rfb-good{position:relative;display:flex;flex-direction:column;align-items:center;padding:0 9px 6px;background:radial-gradient(60% 66px at 50% 42px,#ffe2a357,#0000),linear-gradient(#060c0a 0,#14241e 76px,#0b1714a6 76px) no-repeat}
.rfb-good::before{content:"";position:absolute;left:0;right:0;top:70px;height:13px;background:linear-gradient(#ffffff66,#fff0 3px,#0000 60%,#0007),var(--rf-st) 0 0/240px,#8a9a8f;box-shadow:0 5px 6px #000b}
.rfb-good:nth-child(even)::before{background-position:0 0,110px 60px,0 0}
.rfb-good>.art{position:relative;z-index:1;display:flex;height:76px;align-items:flex-end;justify-content:center;filter:drop-shadow(0 4px 2px #000c)}
.rfb-good>.own{position:absolute;z-index:2;right:7px;top:6px;padding:0 8px;border-radius:7px;background:#0b1512;box-shadow:0 0 0 1px #0a0d0c,0 0 0 2px #e0ad45;color:#ffd96a;font-size:14px;font-weight:900;line-height:21px;font-variant-numeric:tabular-nums}
.rfb-good>b{display:flex;min-height:34px;align-items:center;margin-top:10px;text-align:center;color:#fff6dc;font-size:13px;font-weight:900;line-height:1.25}
.rfb-good>p{flex:1;color:#cdd8cb;font-size:10px;font-weight:700;line-height:1.5}
.rfb-good>.where{align-self:stretch;margin-top:6px;padding:4px 4px;border-radius:7px;background:#070d0b;box-shadow:inset 0 1px 3px #000,0 0 0 1px #47574f;color:#ffe9a0;font-size:11px;font-weight:900;line-height:1.35;text-align:center}
${RF_H} .rfb-good>.mhg-plate.mhg-plate{align-self:stretch;margin:7px 2px 6px}
${refreshItemBagCss()}
/* ---- プロフィール: その人の石碑 ---- */
.rfb-me,.rfb-pal{width:100%;max-width:28rem;margin-inline:auto;padding:4px 3px 14px}
.rfb-me-card,.rfb-pal-card{position:relative;isolation:isolate;margin:3px 4px 16px;border-radius:9px;background:#0e1f19;box-shadow:0 0 0 2px #e0ad45,0 0 0 6px #6f857a,0 0 0 7.5px #0a0d0c,0 10px 12px 4px #0008}
.rfb-me-card>.bg{position:absolute;z-index:-1;left:0;top:0;width:100%;height:196px;object-fit:cover;object-position:60% 50%;border-radius:9px 9px 0 0;-webkit-mask:linear-gradient(#000 80%,#0000);mask:linear-gradient(#000 80%,#0000)}
.rfb-me-stage{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);align-items:end;height:186px}
.solo .rfb-me-stage{grid-template-columns:minmax(0,1fr)}
.rfb-me-face{position:relative;align-self:center;justify-self:center;width:124px;height:124px;margin-top:6px;border:5px solid transparent;border-radius:50%;background:radial-gradient(circle at 50% 40%,#4d7265,#14251f 75%) padding-box,${RF_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 5px 0 2px #5a3d12,0 10px 10px 2px #000a}
.rfb-me-face>.pen,.rfb-me-face .pen{position:absolute;right:-2px;bottom:-2px;display:flex;width:30px;height:30px;align-items:center;justify-content:center;border:2px solid transparent;border-radius:50%;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c;color:#fff6dc}
.rfb-me-mon{position:relative;display:flex;height:100%;align-items:flex-end;justify-content:center;padding-bottom:40px}
.rfb-me-mon::before{content:"";position:absolute;left:12%;right:12%;bottom:30px;height:30px;border-radius:50%;background:radial-gradient(closest-side,#7d9388,#33473f 88%,#0a0d0c);box-shadow:0 5px 0 #1a2621,0 9px 8px #000a}
.rfb-me-mon .mon{position:relative;display:block;width:100%;height:146px;object-fit:contain;object-position:50% 100%;--mh-art-py:100%;filter:drop-shadow(0 4px 3px #000a)}
.rfb-me-mon.none>.mh-mark{position:relative;margin-bottom:26px;opacity:.75}
.rfb-me-mon>.plate{position:absolute;left:4px;right:6px;bottom:0;display:flex;min-height:36px;flex-wrap:wrap;align-items:center;justify-content:center;column-gap:7px;padding:2px 4px;border-radius:8px;background:#0b1512e6;box-shadow:0 0 0 1px #0a0d0c,0 0 0 2px #8fa398;text-align:center;line-height:1.25}.rfb-me-mon>.plate small{width:100%;color:#cdbf9b;font-size:10px;font-weight:700}.rfb-me-mon>.plate b{color:#fff6dc;font-size:12px;font-weight:900}.rfb-me-mon>.plate em{display:flex;align-items:center;gap:2px;color:#ffb3d1;font-size:11px;font-style:normal;font-weight:900}
.rfb-me-name{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 8px;margin-top:8px;padding:2px 11px 10px;border-top:2px solid #e0ad45;background:${RF_POLISH}}
.rfb-me-name>button{display:flex;min-width:0;min-height:44px;align-items:center;gap:7px;color:#cdbf9b;text-align:left}.rfb-me-name>button>b{min-width:0;color:#fff6dc;font-size:21px;font-weight:900;line-height:1.15;overflow-wrap:anywhere}.rfb-me-name>button>svg{flex:none}
.rfb-me-name>.lv{display:flex;align-items:baseline;gap:5px;white-space:nowrap}.rfb-me-name>.lv small{color:#cdbf9b;font-size:10px;font-weight:700}.rfb-me-name>.lv strong{color:#ffd96a;font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1.1;text-shadow:0 2px 2px #000}
.rfb-me-name>:is(.rfb-gauge,[data-profile-title]){grid-column:1/-1}.rfb-me-name>.rfb-gauge{font-size:11px}.rfb-me .rfb-gauge::before,.rfb-me-name .rfb-gauge::before{background:linear-gradient(#ffe48a 0 42%,#e0a32a 42%)}
.rfb-me-say{display:flex;width:100%;min-height:46px;align-items:center;gap:9px;padding:5px 11px;border-top:1px solid #47574f;border-radius:0 0 9px 9px;background:#16261f;color:#cdbf9b;text-align:left}.rfb-me-say>span{min-width:0;flex:1}.rfb-me-say small{display:block;font-size:10px;font-weight:700}.rfb-me-say b{display:block;color:#fff;font-size:13px;font-weight:900;line-height:1.35;overflow-wrap:anywhere}
.rfb-purse{display:grid;grid-template-columns:repeat(3,auto);margin:0 0 12px;border:2px solid transparent;border-radius:11px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 6px #0007}
.rfb-purse>span{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:3px 4px;min-width:0;padding:7px 5px 6px 7px}.rfb-purse>span+span{border-left:1px solid #47574f}.rfb-purse b{grid-column:1/-1}.rfb-purse small{color:#cdbf9b;font-size:10px;font-weight:700;line-height:1.2;white-space:nowrap}.rfb-purse b{color:#ffd96a;font-size:14px;font-weight:900;line-height:1.25;font-variant-numeric:tabular-nums;white-space:nowrap}.rfb-purse b.long{font-size:12px;letter-spacing:-.04em}@media(max-width:389px){.rfb-purse b{font-size:13px;letter-spacing:-.03em}}
/* 1番の記録: 3つの勲章 */
.rfb-medals{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-bottom:16px;padding-top:2px}
.rfb-medals>div{display:flex;min-width:0;flex-direction:column;align-items:center;text-align:center}.rfb-medals .rfb-disc{--d:64px;border-width:4px;background:radial-gradient(circle at 50% 38%,#5f8576,#14251f 78%) padding-box,${RF_GOLD};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #5a3d12,0 7px 7px #0008}
.rfb-medals small{position:relative;margin-top:8px;color:#cdd8cb;font-size:10px;font-weight:700;line-height:1.3}.rfb-medals b{color:#ffd96a;font-size:15px;font-weight:900;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap;letter-spacing:-.02em;text-shadow:0 1px 2px #000}
.rfb-medals .none .rfb-disc{border-color:transparent;background:radial-gradient(circle at 50% 38%,#33473f,#101c18 78%) padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}.rfb-medals .none .rfb-disc>*{opacity:.55}.rfb-medals .none b{color:#cdd8cb;font-size:13px}
/* 扉 */
.rfb-doors{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 10px;margin-bottom:14px}
.rfb-door{position:relative;isolation:isolate;display:flex;height:112px;flex-direction:column;justify-content:flex-end;margin:2px 5px 6px;border-radius:9px;background:#0e1f19;box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c,0 5px 0 6.5px #2a3a33;overflow:hidden;text-align:left;transition:transform 60ms ease-out}
.rfb-door{overflow:visible}.rfb-door>.bg{position:absolute;z-index:-1;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%;border-radius:9px}
.rfb-door>.art{position:absolute;right:10px;top:7px;filter:drop-shadow(0 4px 3px #000a)}.rfb-door>.stand{position:absolute;right:4px;top:-4px;width:auto;height:240px;max-width:none;clip-path:inset(0 0 124px 0);filter:drop-shadow(0 3px 2px #0009)}
.rfb-door>span:last-child{position:relative;padding:4px 9px 5px;line-height:1.25;border-radius:0 0 9px 9px;background:#0a1512e6}.rfb-door b{display:block;color:#fff6dc;font-size:17px;font-weight:900;line-height:1.2}.rfb-door small{display:block;color:#cdd8cb;font-size:10px;font-weight:700}
.rfb-door:active{transform:translateY(4px);box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c}
.rfb-doors>.rounds{grid-column:1/-1;display:flex;justify-content:space-around}
.rfb-round{position:relative;display:flex;width:80px;flex-direction:column;align-items:center}.rfb-round>.rfb-disc{--d:66px;border-width:4px;background:var(--rf-st) 50% 50%/240px padding-box,linear-gradient(#4a665b,#4a665b) padding-box,${RF_GOLD};background-blend-mode:normal;box-shadow:inset 0 0 0 2px #0a0d0c80,0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 9px 8px #0008;transition:transform 60ms ease-out}
.rfb-round:active>.rfb-disc{transform:translateY(4px);box-shadow:inset 0 2px 5px #000a,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
.rfb-round>b{margin-top:9px;color:#fff6dc;font-size:13px;font-weight:900;line-height:1.2;white-space:nowrap;text-shadow:0 1px 2px #000}.rfb-round>small{min-height:14px;color:#cdd8cb;font-size:11px;font-weight:700;line-height:14px;white-space:nowrap}
.rfb-round>em{position:absolute;right:2px;top:-4px;display:flex;min-width:24px;height:24px;align-items:center;justify-content:center;padding:0 6px;border-radius:12px;background:#d8322a;box-shadow:0 0 0 2px #0a0d0c;color:#fff;font-size:12px;font-style:normal;font-weight:900}
.rfb-deck>:first-child{min-height:64px;padding:9px 12px;border:3px solid transparent;border-radius:13px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}.rfb-deck small{color:#cdbf9b}
/* 記録 */
.rfb-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 9px;padding:6px 3px}
.rfb-mode{position:relative;display:grid;grid-template-columns:46px minmax(0,1fr);align-items:center;gap:6px 7px;padding:7px 8px 8px 6px;border:3px solid transparent;border-radius:13px;background:${rfStone('#38544a', 10, 0, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,0 8px 8px #0008;text-align:left}
.rfb-mode:nth-child(3n+2){background-position:0 0,130px 80px,0 0,0 0}.rfb-mode:nth-child(3n){background-position:0 0,220px 170px,0 0,0 0}
.rfb-mode:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #1a2621}
.rfb-mode>.rfb-disc{--d:44px;border-width:2px;border-color:transparent;background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--c) 55%,#14251f),#0f1b17 80%) padding-box,linear-gradient(var(--c),color-mix(in srgb,var(--c) 45%,#000)) border-box}.rfb-mode>.rfb-disc>.mh-mark{color:#fff!important}
.rfb-mode>b{color:#fff6dc;font-size:13px;font-weight:900;line-height:1.25;${RF_CARVE}}
.rfb-mode>.num{grid-column:1/-1;display:flex;min-height:36px;align-items:baseline;justify-content:center;gap:5px;padding:4px 3px;border-radius:7px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000;white-space:nowrap}.rfb-mode>.num strong{color:#ffd96a;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:-.02em}.rfb-mode>.num small{color:#cdd8cb;font-size:10px;font-weight:700}.rfb-mode>.num.none{align-items:center;color:#93a299;font-size:13px;font-weight:900}
.rfb-mode.wide{grid-column:1/-1}.rfb-mode>.best{grid-column:1/-1;color:#fff6dc;font-size:11px;font-weight:700;text-shadow:0 1px 2px #000}.rfb-mode>.rfb-gauge{grid-column:1/-1}
${RF_H} [data-rfb="profile"] [data-profile-rhythm-history]{border:3px solid transparent;border-radius:13px;background:linear-gradient(90deg,#0a1512f2,#0a1512b3 60%,#0a151240) padding-box,url("images/home-refresh/home/beat-scene.webp") 50% 30%/100% padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}
${RF_H} [data-rfb="profile"] [data-profile-playtime]{border:0;border-radius:10px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #47574f}
/* 見た目: アイコンを載せる、紋の無い丸い台(円盤石ではない) */
${RF_H} [data-profile-looks-stage]{border-radius:10px;background:linear-gradient(#0a151200,#0a1512a6),url("images/home-refresh/home/profile-stage.webp") 50% 50%/cover;box-shadow:0 0 0 1.5px #e0ad45}
${RF_H} [data-profile-looks-hero]{border:7px solid transparent;background:radial-gradient(circle at 50% 40%,#4d7265,#14251f 75%) padding-box,${RF_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 6px 0 2px #5a3d12,0 12px 12px 2px #000a}
${RF_H} [data-profile-looks] .mhg-tap{border:3px solid transparent;border-radius:13px;background:${rfStone('#38544a', 10, 0, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}
${RF_H} [data-profile-looks] .mhg-tap:nth-child(even){background-position:0 0,130px 80px,0 0,0 0}
/* 助手 */
.rfb-pal-card{height:252px;overflow:visible}.rfb-pal-card>.bg{position:absolute;z-index:-1;inset:0;width:100%;height:100%;object-fit:cover;border-radius:9px}
.rfb-pal-card>.stand{position:absolute;right:4%;bottom:0;width:auto;height:248px;max-width:46%;object-fit:contain;object-position:50% 100%;--mh-art-py:100%;filter:drop-shadow(0 4px 3px #000a)}
.rfb-pal-card>.in{position:absolute;left:0;top:0;bottom:0;display:flex;width:56%;flex-direction:column;justify-content:center;gap:7px;padding:8px 10px;border-radius:9px 0 0 9px;background:#0a1512e0;border-right:2px solid #e0ad45}
.rfb-pal-card .name b{display:block;color:#fff6dc;font-size:20px;font-weight:900;line-height:1.2}.rfb-pal-card .name small{color:color-mix(in srgb,var(--a) 60%,#fff);font-size:11px;font-weight:900}
.rfb-pal-card .lv{display:flex;align-items:baseline;gap:4px;color:#e9dfc4;white-space:nowrap}.rfb-pal-card .lv>svg{align-self:center}.rfb-pal-card .lv small{font-size:10px;font-weight:700}.rfb-pal-card .lv strong{color:#ffd96a;font-size:27px;font-weight:900;line-height:1}
.rfb-pal-card .rfb-gauge{flex:none}.rfb-pal-card .rfb-gauge::before{background:linear-gradient(#ff9fc6 0 42%,#e0568f 42%)}
.rfb-pal-card .call{display:flex;min-height:32px;align-items:center;gap:6px;color:#cdbf9b;text-align:left}.rfb-pal-card button.call{min-height:44px}.rfb-pal-card .call small{flex:none;font-size:10px;font-weight:700}.rfb-pal-card .call b{min-width:0;color:#fff;font-size:12px;font-weight:900;line-height:1.25}
${RF_H} .rfb-pal-card .mhg-plate.mhg-plate{width:calc(100% - 4px);margin:0 2px 4px;font-size:13px}
.rfb-nextframe{display:flex;width:100%;align-items:center;gap:12px;margin-bottom:14px;padding:7px 12px 7px 9px;border:3px solid transparent;border-radius:13px;background:${rfStone('#38544a', 60, 40, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621;text-align:left}.rfb-nextframe:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}.rfb-nextframe small{display:block;color:#ffe9a0;font-size:11px;font-weight:700;text-shadow:0 1px 2px #000}.rfb-nextframe b{color:#fff6dc;font-size:15px;font-weight:900;${RF_CARVE}}
.rfb-h{margin:0 2px 9px;color:#ffe9a0;font-size:13px;font-weight:900}
.rfb-pals{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 4px}.rfb-pals>button{position:relative;display:flex;flex-direction:column;align-items:center;padding:7px 2px 5px;border-radius:12px;text-align:center}.rfb-pals>button[aria-pressed="false"]{opacity:.82}
.rfb-pals>button[aria-pressed="true"]{border:3px solid transparent;padding:4px 0 2px;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}
.rfb-pals em{position:relative;margin-top:-9px;padding:0 7px;border-radius:6px;background:#0b1512;box-shadow:0 0 0 1.5px var(--a);color:#ffd96a;font-size:11px;font-style:normal;font-weight:900;line-height:16px}.rfb-pals b{margin-top:4px;color:#fff6dc;font-size:13px;font-weight:900;line-height:1.2;text-shadow:0 1px 2px #000}.rfb-pals small{color:#dfe8dd;font-size:10px;font-weight:700;line-height:1.3;text-shadow:0 1px 2px #000}
.rfb-pal [data-assistant-peer-map]{margin-top:14px}
/* ---- 思い出: 写真を貼った帳面 ---- */
${RF_H} .rfb-album{border:3px solid transparent;border-radius:16px;background:linear-gradient(#14231eE0,#101c18E0) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD};box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
.rfb-photo{position:relative;display:flex;flex:none;width:84px;height:60px;align-items:flex-end;justify-content:center;overflow:hidden;border:4px solid #f1e7cf;border-bottom-width:7px;border-radius:2px;background:linear-gradient(#4a665b,#22382f);box-shadow:0 0 0 1px #0a0d0c,0 3px 5px #000a}.rfb-photo>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.rfb-photo>span{position:relative;display:flex}.rfb-photo>span>*{margin:0 -4px -2px}.rfb-photo.none{align-items:center;border-color:#4a5650;background:#101c18;filter:brightness(.85)}
${RF_H} .rfb-album :is([data-event-replay-genre],[data-event-replay-group],[data-event-replay-episode],[data-event-replay-open]){border:3px solid transparent;border-radius:12px;background:${rfStone('#38544a', 10, 0, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621;margin-bottom:5px;padding:7px 9px}
${RF_H} .rfb-album :is([data-event-replay-genre],[data-event-replay-group],[data-event-replay-episode],[data-event-replay-open]):nth-child(3n+2){background-position:0 0,130px 80px,0 0,0 0}
${RF_H} .rfb-album :is([data-event-replay-genre],[data-event-replay-group],[data-event-replay-episode],[data-event-replay-open]):active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} .rfb-album button :is(small,b){text-shadow:0 1px 2px #000}${RF_H} .rfb-album button small{color:#e3ddc6}${RF_H} .rfb-album .bg-black\\/50{height:9px;background:#070d0b;box-shadow:0 0 0 1px #5d7168}
${RF_H} .rfb-album [data-event-replay-genre]{min-height:148px}${RF_H} .rfb-album [data-event-replay-genre="event"]{border-width:3px;background:${rfStone('#4a665b', 30, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12}
.rfb-album .photos{display:flex;justify-content:center}.rfb-album .photos .rfb-photo{width:56px;height:48px}${RF_H} .rfb-album [data-event-replay-genre] img.h-8{width:23px;height:23px;box-shadow:0 0 0 1px #0a0d0c}${RF_H} .rfb-album div>span[aria-hidden].w-\\[76px\\]{width:0}.rfb-album .photos .rfb-photo:first-child{transform:rotate(-6deg)}.rfb-album .photos .rfb-photo+.rfb-photo{margin-left:-10px;transform:rotate(5deg) translateY(4px)}
${RF_H} .rfb-album div:has(>.rfb-photo.none){border:0;border-radius:12px;background:#121c18;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #3b4a43;opacity:1;padding:6px 9px}
${RF_H} .rfb-album :is([data-event-replay-back],[data-event-replay-genre-back]){border-radius:9px;background:none;color:#cdbf9b}
${RF_H} .rfb-album>div>.shrink-0+span>b,${RF_H} .rfb-album>h3{color:#fff6dc;${RF_CARVE}}
/* 助手どうしの関係図 */
${RF_H} .rfb-pal [data-assistant-peer-map]{border:3px solid transparent;border-radius:13px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}.rfb-pal [data-assistant-peer-map] button{min-height:44px}.rfb-pal [data-assistant-peer-node]>span:last-child,.rfb-pal [data-assistant-peer-next]{font-size:11px}
/* プロフィールの関係図。名前と段、次の段までの値とゲージを2行にそろえる */
.rfb-pal [data-assistant-peer-row]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px}
.rfb-pal [data-assistant-peer-row]>span{font-size:11px}
.rfb-pal [data-assistant-peer-row]>span:nth-child(2){text-align:right}
.rfb-pal [data-assistant-peer-row]>span[aria-hidden]{grid-area:2/2;width:100%}
/* ---- フレンド: その人の顔と、好きなモンスター ---- */
${RF_H} [data-rfb="friends"] [data-friend-row],${RF_H} [data-rfb="friends"] .rfb-person{position:relative;min-height:78px;padding:6px 7px;gap:8px;border:3px solid transparent;border-radius:14px;background:${rfStone('#30493f', 10, 0, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621,0 7px 7px #0007;margin-bottom:3px}
${RF_H} [data-rfb="friends"] [data-friend-row]:nth-of-type(3n+2){background-position:0 0,130px 80px,0 0,0 0}
${RF_H} [data-rfb="friends"] [data-friend-row]:has([data-friend-presence="online"]){background:${rfStone('#3f6a57', 60, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12,0 7px 7px #0007}
${RF_H} [data-rfb="friends"] [data-friend-row]:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
.rfb-face{position:relative;display:flex;flex:none;width:60px;height:60px;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle at 50% 40%,#4d7265,#14251f 75%);box-shadow:0 0 0 2.5px #8fa398,0 0 0 4px #0a0d0c,0 5px 4px 2px #0008}.rfb-face.on{box-shadow:0 0 0 2.5px #7fe0a0,0 0 0 4px #0a0d0c,0 5px 4px 2px #0008}
.rfb-who{min-width:0;flex:1;padding:4px 7px;border-radius:8px;background:#0b1512c4}.rfb-who>b{display:block;overflow:hidden;color:#fff6dc;font-size:15px;font-weight:900;line-height:1.3;text-overflow:ellipsis;white-space:nowrap}${RF_H} .rfb-who :is(small,span){font-size:10px}${RF_H} .rfb-who>span{overflow:visible;font-size:11px;line-height:1.35;white-space:normal}
.rfb-fav{position:relative;display:flex;flex:none;width:52px;height:62px;align-items:flex-end;justify-content:center;margin:0 -3px 0 -5px}.rfb-fav::before{content:"";position:absolute;left:4px;right:4px;bottom:0;height:13px;border-radius:50%;background:radial-gradient(closest-side,#8fa398,#33473f 88%,#0a0d0c)}.rfb-fav>img{position:relative;width:56px;max-width:none;height:58px;margin-bottom:4px;object-fit:contain;object-position:50% 100%;--mh-art-py:100%;filter:drop-shadow(0 2px 2px #000a)}
${RF_H} [data-rfb="friends"] [data-friend-star]{width:44px;border:0;border-radius:50%;background:radial-gradient(circle at 50% 40%,#22382f,#0b1512 75%);box-shadow:inset 0 1px 3px #000,0 0 0 1.5px #5d7168}${RF_H} [data-rfb="friends"] [data-friend-star="on"]{background:radial-gradient(circle at 50% 38%,#8a6418,#33240a 78%);box-shadow:0 0 0 1.5px #e0ad45,0 0 0 2.5px #0a0d0c}
${RF_H} .rfb-buddy-name{margin-top:-6px;padding:8px 10px 10px}${RF_H} .rfb-buddy-name>b{font-size:20px}.rfb-buddy-name [data-friend-note-edit]{min-height:44px}
${RF_H} [data-rfb="friends"] :is([data-friend-favorite],[data-card-share-tile]){min-height:0;border:3px solid transparent;border-radius:13px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}
${RF_H} [data-rfb="friends"] [data-friend-note-edit]{border:0;border-radius:9px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #8a6a2c;color:#ffe9a0}
${RF_H} [data-rfb="friends"] [data-friend-star]{color:#8fa398;font-size:21px}${RF_H} [data-rfb="friends"] [data-friend-star="on"]{color:#ffd96a}
${RF_H} [data-rfb="friends"] .rfb-person:not([data-friend-row]){flex-wrap:wrap}${RF_H} [data-rfb="friends"] .rfb-person:not([data-friend-row])>.flex{width:100%;gap:9px;padding:2px 2px 4px}${RF_H} [data-rfb="friends"] .rfb-person:not([data-friend-row])>.flex>button{flex:1}
${RF_H} [data-friends-profile] .mh-screen-head h2{font-size:15px}@media(max-width:359px){${RF_H} [data-friends-profile] .mh-screen-head h2{font-size:13px;letter-spacing:-.03em}}${RF_H} [data-friends-profile] [data-friend-favorite]:only-child{grid-column:1/-1}
${RF_H} [data-rfb="friends"] [data-alf-profile-visit-go]{border:2px solid transparent;border-radius:10px;color:#fff6dc;background:${rfStone('#587568', 30, 90)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}${RF_H} [data-rfb="friends"] [data-alf-profile-visit-go]:disabled{border-color:transparent;color:#99a39e;background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e;text-shadow:none;opacity:1}
/* 主(1つ)・副・危ない。フレンドの画面のボタンは、色の役をここでそろえる */
${RF_H} [data-rfb="friends"] button.border:not([data-friend-star],[data-friend-note-edit],.mh-tab){border:2px solid transparent;border-radius:10px;color:#fff6dc;font-size:13px;background:${rfStone('#587568', 150, 40)};${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-rfb="friends"] button.border:not([data-friend-star],[data-friend-note-edit],.mh-tab).border-emerald-400\\/60{color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};text-shadow:0 1px 0 #fff6}
${RF_H} [data-rfb="friends"] button.border:not([data-friend-star],[data-friend-note-edit],.mh-tab):is(.border-rose-400\\/50){background:${rfStone('#a8382a', 20, 70)}}
${RF_H} [data-rfb="friends"] button.border:not([data-friend-star],[data-friend-note-edit],.mh-tab):active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}${RF_H} [data-rfb="friends"] button.border:not([data-friend-star],[data-friend-note-edit],.mh-tab):disabled{border-color:transparent;color:#99a39e;background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e;text-shadow:none;opacity:1}
${RF_H} [data-rfb="friends"] [data-friend-fold]{min-height:52px;font-size:14px}${RF_H} [data-rfb="friends"] [data-friend-fold][aria-expanded="true"]{border-width:3px;background:${rfStone('#5e8274', 90, 30)}}
${RF_H} [data-rfb="friends"] [data-friend-code]{margin:9px 0 12px;padding:9px 0;border:3px solid transparent;border-radius:11px;background:${RF_POLISH} padding-box,${RF_GOLD};color:#ffd96a;box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-rfb="friends"] :is(dt,.text-\\[9px\\],.text-\\[8\\.5px\\]){font-size:10px}
.rfb-buddy{position:relative;isolation:isolate;margin:4px 6px 16px;border-radius:9px;background:#0e1f19;box-shadow:0 0 0 2px #e0ad45,0 0 0 6px #6f857a,0 0 0 7.5px #0a0d0c,0 10px 12px 4px #0008}
@media(max-width:359px){${RF_H} [data-rfb="friends"] .mh-tab.mh-tab{padding-inline:2px;font-size:11px;letter-spacing:-.03em}${RF_H} [data-profile-looks] .mhg-seg.mhg-seg>button{padding-inline:0;letter-spacing:-.06em}${RF_H} [data-profile-looks] .mhg-tap b{letter-spacing:-.06em}${RF_H} [data-profile-looks] .mhg-tap{padding-inline:4px}${RF_H} [data-profile-looks] .mhg-tap>span{gap:4px}${RF_H} [data-profile-looks] .mhg-tap>span>.h-11{width:32px;height:32px}.rfb-who>span{word-break:auto-phrase;letter-spacing:-.03em}.rfb-person .rfb-fav{width:40px}.rfb-fav>img{width:44px}.rfb-who>b{font-size:13px}.rfb-face{width:50px;height:50px}.rfb-face>*{transform:scale(.83)}.rfb-album .photos .rfb-photo{width:52px}.rfb-me-face{width:104px;height:104px}.rfb-me-name>button>b{font-size:18px}.rfb-purse i{display:none}.rfb-purse>span{grid-template-columns:minmax(0,1fr);padding-inline:5px 1px}.rfb-purse b,.rfb-purse b.long{font-size:12px;letter-spacing:-.05em}.rfb-round>small{letter-spacing:-.05em}.rfb-medals b{font-size:13px}.rfb-mode{padding-inline:4px 5px}.rfb-mode>b{font-size:12px}.rfb-mode>.num strong{font-size:16px}.rfb-mode>.num small{letter-spacing:-.04em}.rfb-round{width:70px}.rfb-round>.rfb-disc{--d:58px}.rfb-pal-card>.stand{right:0}.rfb-pals>button>:first-child{transform:scale(.88)}.rfb-stage>.in{min-height:104px;width:66%;gap:5px;padding-left:8px}${RF_H} .rfb-stage .mhg-plate.mhg-plate{font-size:13px}.rfb-stage>.who{height:96%}.rfb-quest{grid-template-columns:66px minmax(0,1fr);column-gap:7px;padding-inline:4px 8px}.rfb-quest .rfb-rname{letter-spacing:-.04em}.rfb-quest .rfb-disc{--d:52px}${RF_H} .rfb-gift .mhg-plate.mhg-plate{min-width:80px;font-size:13px}${RF_H} .rfb-stage.slim .mhg-plate.mhg-plate{font-size:12px;letter-spacing:-.06em}${RF_H} .rfb-stage.slim .mhg-plate.thin.thin{font-size:11px}.rfb-good{padding-inline:6px}}
${rfLand(`R .rfb-stage{width:calc(100% - 14px);margin:6px auto 8px}R .rfb-stage>.in{min-height:0;gap:4px;padding-block:6px;width:72%}R .rfb-dots{display:none}R .rfb-stage .rfb-big b{font-size:22px}R .rfb-stage .mhg-plate.mhg-plate{min-height:44px;margin-bottom:5px;font-size:13px}R .rfb-gift .mhg-plate.mhg-plate{min-width:88px;font-size:13px}R [data-rfb="items"]::after{content:"";grid-column:1;grid-row:4/-1;align-self:stretch;min-height:60px;border-radius:12px;background:linear-gradient(#0000 60%,#0a1512b3),url("images/home-refresh/home/gift-stage.webp") 60% 60%/cover;box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c;margin:8px 8px 10px}R .rfb-list{max-width:none;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:9px;padding-top:9px}R .rfb-list>:not(article){grid-column:1/-1}R .rfb-quest{height:100%;padding-block:6px}R .rfb-quest .mhg-plate.mhg-plate{min-width:88px;padding-inline:8px;font-size:13px}R .rfb-quest .rfb-goal{gap:4px}R .rfb-shelf{max-width:none}R .rfb-good{padding-bottom:3px}R .rfb-shelf>.goods{grid-template-columns:repeat(3,minmax(0,1fr))}R .rfb-good{background:radial-gradient(60% 50px at 50% 34px,#ffe2a357,#0000),linear-gradient(#060c0a 0,#14241e 64px,#0b1714a6 64px) no-repeat}R .rfb-good::before{top:60px;height:10px}R .rfb-good>.art{height:65px}R .rfb-good>.art>.rfb-item{width:52px!important;height:52px!important}R .rfb-stage.slim .mhg-plate.mhg-plate{font-size:12px;letter-spacing:-.06em}R .rfb-stage.slim .mhg-plate.thin.thin{font-size:10px}R .rfb-stage.slim>.in{width:84%;gap:3px}R .rfb-good>b{margin-top:7px;min-height:32px}R .rfb-shelf:first-child{padding-top:9px}R [data-login-bonus-list]{max-width:42rem;padding-bottom:10px}R .rfb-daybox{max-height:158px}R .rfb-days{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px}R .rfb-days>div::before{display:none}
R .mh-screen-head h2>*{white-space:nowrap}R [data-rfb="gift"] .mh-screen-head h2{font-size:18px;letter-spacing:0}R [data-rfb="profile"] .mh-screen-head>.mh-button>span{display:none}R .rfb-me-name>button{grid-column:1/-1}R .rfb-me-name>.rfb-gauge{grid-column:1;grid-row:2}R .rfb-me-name>.lv{grid-column:2;grid-row:2}R .rfb-me :is(.plate b,small){word-break:keep-all}R .rfb-quest .rfb-goal{flex-wrap:wrap;gap:5px}R .rfb-quest .rfb-goal .mhg-plate.mhg-plate{width:100%;min-width:0;margin:0 0 5px;padding-inline:8px}
R [data-rfb="friends"] .mh-tab.mh-tab{padding-inline:2px;font-size:11px}R [data-rfb="gift"] .rfb-list{display:flex;align-items:stretch}
R .rfb-me{display:grid;max-width:none;grid-template-columns:minmax(0,1.08fr) minmax(0,1fr);align-items:start;gap:0 12px;padding-top:10px}R .rfb-me-card{grid-row:1/4;margin:3px 5px 14px 7px}R .rfb-me-stage{height:148px}R .rfb-me-card>.bg{height:156px}R .rfb-me-face{width:92px;height:92px;margin-top:0}R .rfb-me-mon{padding-bottom:38px}R .rfb-me-mon .mon{height:110px}R .rfb-me-name{margin-top:4px}R .rfb-me-name>button>b{font-size:17px}R .rfb-me-name>button{min-height:44px}R .rfb-me-name>.lv strong{font-size:21px}R .rfb-purse{grid-column:2;grid-row:1;margin-bottom:9px}R .rfb-purse i{display:none}R .rfb-purse>span{grid-template-columns:minmax(0,1fr);padding:4px 3px 4px 6px}R .rfb-purse b{font-size:12px}R .rfb-medals{grid-column:2;grid-row:2;margin-bottom:10px}R .rfb-medals .rfb-disc{--d:46px}R .rfb-medals .rfb-disc>*{transform:scale(.74)}R .rfb-medals small{margin-top:6px}R .rfb-medals b{font-size:12px}R .rfb-doors{grid-column:2;grid-row:3;gap:8px 4px}R .rfb-door{height:84px}R .rfb-door>.art{width:44px;height:44px;top:3px}R .rfb-door>.stand{height:190px;clip-path:inset(0 0 100px 0)}R .rfb-door b{font-size:14px}R .rfb-round{width:58px}R .rfb-round>.rfb-disc{--d:52px}R .rfb-round>.rfb-disc>*{transform:scale(.8)}R .rfb-round>b{font-size:11px}R .rfb-round>small{font-size:10px}R .rfb-deck{grid-column:1/-1}
R [data-rfb="profile"]::after{content:"";grid-column:1;grid-row:4/-1;align-self:stretch;min-height:50px;border-radius:12px;background:linear-gradient(#0000 60%,#0a1512b3),url("images/home-refresh/home/profile-stage.webp") 80% 50%/cover;box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c;margin:8px 8px 10px}
R [data-rfb="friends"] [data-friend-row]{min-height:70px}R .rfb-album [data-event-replay-genre]{min-height:118px}R [data-friends-profile] .mh-screen-head h2{font-size:13px;letter-spacing:-.02em}R .rfb-album.rfb-album{max-width:42rem;padding:12px}R .rfb-album [data-event-replay-genres]{grid-template-columns:repeat(4,minmax(0,1fr))}R .rfb-album :is([data-event-replay-groups],[data-event-replay-genre-list],[data-event-replay-episodes]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:8px}R .rfb-album :is([data-event-replay-groups],[data-event-replay-genre-list],[data-event-replay-episodes])>*{margin-top:0}R .rfb-pal{max-width:none;padding-top:8px}R .rfb-modes{grid-template-columns:repeat(3,minmax(0,1fr))}R .rfb-mode.wide{grid-column:auto}R .rfb-mode>.num strong{font-size:16px}R .rfb-pals{grid-template-columns:repeat(8,minmax(0,1fr))}R .rfb-pals>button>:first-child{transform:scale(.86)}R .rfb-pals small{display:none}`)}
`;
