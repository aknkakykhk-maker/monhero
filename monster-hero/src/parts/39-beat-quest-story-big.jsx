// ビートクエストのお話の、画面いっぱいの見せ場(社長 r1226-361「見せ場を大きくして入れる」)。39-beat-quest-story-stand.jsx から呼ぶ。見た目だけ
//   台本の行の big:"three:j2" … 立っている3体が順番に跳ね、最後の1体で麦が色づく / big:"join:j1" … 仲間になった1体が前へ跳んできて、板が下りる
//   会話の窓は下へしまう。終わると自分で次の行へ進む(onEnd)。押すと最後の形まで進み、もう1回で次の行(beatQuestStoryHurry)
const BEAT_QUEST_BIG_MS = Object.freeze({ three: 4000, join: 3400 }); // 出てから次の行へ進むまで(ミリ秒)
const BEAT_QUEST_BIG_HOP = 300, BEAT_QUEST_BIG_STEP = 500, BEAT_QUEST_BIG_LAND = 390; // 1体目が跳ねるまで / 次が跳ねるまで / 跳ねてから足が着くまで
const beatQuestBigOf = (line) => { const [kind, who] = String((line && line.big) || '').split(':'); return Object.hasOwn(BEAT_QUEST_BIG_MS, kind) ? { kind, who, sp: beatQuestStandMons(`mon:${who}`)[0] || '' } : null; };
// 板に書く字。台本の文の最後の1文を2つに分ける(横は1行・縦は2行)
const beatQuestBigText = (line) => { const t = String((line && line.fxText) || '').split('。').filter(Boolean).pop() || '', tail = '仲間に加わった', at = t.endsWith(tail) ? t.length - tail.length : t.indexOf('、') + 1; return [t.slice(0, at), t.slice(at)].filter(Boolean); };
const BeatQuestStoryBig = ({ script, step, ids, onEnd }) => {
  const line = script[step], big = beatQuestBigOf(line), { kind, sp, who } = big, end = React.useRef(onEnd); end.current = onEnd;
  React.useEffect(() => { let t = 0; const go = () => { if (document.hidden) { t = setTimeout(go, 500); return; } if (end.current) end.current(); }; t = setTimeout(go, BEAT_QUEST_BIG_MS[kind]); return () => clearTimeout(t); }, [step]);
  const members = BEAT_QUEST_STORE.get().party.members || [], wheat = who === 'j2', cont = !!(script[step - 1] && script[step - 1].big), sps = ids.filter((id) => id.startsWith('mon:')).map((id) => id.slice(4));
  // 置き場: 主役(sp)は真ん中の手前・ほかは左の奥と右の奥。描く順は奥から
  const at = (x) => (x === sp ? 'c' : sps.filter((y) => y !== sp).indexOf(x) === 0 ? 'l' : 'r'), text = beatQuestBigText(line);
  return (
    <div key={`big${step}`} data-bq-big={kind} data-wheat={wheat ? '' : undefined} data-cont={cont ? '' : undefined} data-n={sps.length} aria-hidden="true" style={{ '--land': `${kind === 'three' ? BEAT_QUEST_BIG_HOP + (sps.length - 1) * BEAT_QUEST_BIG_STEP + BEAT_QUEST_BIG_LAND : 900}ms` }}><style>{BEAT_QUEST_BIG_CSS}</style>
      <div className="pic">{wheat ? <><i className="pale" /><i className="gold" /><i className="sway" /></> : <i />}</div>
      {kind === 'join' ? <i className="ray" /> : null}
      {[...sps].sort((a, b) => (a === sp) - (b === sp)).map((x) => <span key={x} className={`${at(x)}${x === sp ? ' star' : ''}`} style={{ '--i': kind === 'three' ? sps.indexOf(x) : at(x) === 'r' ? 1 : 0 }}><i className="sh" /><i className="dust" /><b><BeatQuestBody m={members.find((m) => !m.from && m.sp === x) || { sp: x }} size={480} className="art" /></b>{kind === 'three' ? <em>とん</em> : null}</span>)}
      <div className="bits">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ '--x': `${(i * 37 + 9) % 100}cqw`, '--y': `${22 + ((i * 53) % 50)}cqh`, '--d': `${(i % 7) * 60}ms`, '--r': `${(i * 67) % 360}deg`, '--c': ['#f4c34a', '#fff3cf', '#c23b34'][i % 3] }} />)}</div>
      <div className="sign" style={{ '--n': Math.max(5, [...(text[0] || '')].length) }}><p>{text.map((t, i) => <span key={i}>{t}</span>)}</p></div>
    </div>
  );
};
const BEAT_QUEST_BIG_CSS = `
[data-bq-big]{position:absolute;z-index:0;inset:0;overflow:hidden;pointer-events:none;container-type:size;background:#2a1a10;animation:bqbIn .25s ease-out both}[data-bq-big][data-cont]{animation:none}
[data-event-story]:has([data-bq-big]) [data-story-sheet]{transform:translateY(calc(100% + 14px));visibility:hidden;transition:transform .28s ease-in,visibility 0s .28s!important}
[data-event-story]:has([data-bq-big]) :is([data-story-banner],[data-story-bg-frame-label]){display:none!important}
[data-bq-big] .pic{--s:max(100cqw,100cqh);--u:.42;--v:.74;--g:92cqh;position:absolute;width:var(--s);height:var(--s);left:clamp(100cqw - var(--s),50cqw - var(--s)*var(--u),0px);top:clamp(100cqh - var(--s),var(--g) - var(--s)*var(--v),0px)}
[data-bq-big][data-wheat] .pic{--u:.5;--v:.69}
[data-bq-big] .pic>i{position:absolute;inset:0;background:url(images/story-bg/bq_village_day.webp) 0 0/100% 100%}[data-bq-big][data-wheat] .pic>i{background-image:url(images/story-bg/bq_wheat_maze.webp)}
[data-bq-big="join"] .pale{display:none}[data-bq-big] .pale{filter:saturate(.3) brightness(.92)}
[data-bq-big="three"] .gold{-webkit-mask:radial-gradient(closest-side,#000 62%,#0000) 50% 50%/340% 340% no-repeat;mask:radial-gradient(closest-side,#000 62%,#0000) 50% 50%/340% 340% no-repeat;animation:bqbGold 1s var(--land) cubic-bezier(.3,.1,.4,1) both}
[data-bq-big] .sway{clip-path:polygon(0 21%,100% 21%,100% 56%,76% 38%,74% 50%,56% 60%,38% 60%,21% 50%,19% 38%,0 60%);transform-origin:50% 60%;opacity:0}[data-bq-big="three"] .sway{animation:bqbSway 1.5s calc(var(--land) + .12s) ease-in-out}
[data-bq-big]>span{position:absolute;left:calc(var(--x) - var(--w)/2);top:calc(var(--f) - var(--w));width:var(--w);height:var(--w)}
[data-bq-big]>.l{--x:20cqw;--f:87cqh;--w:min(27cqw,55cqh)}[data-bq-big]>.r{--x:80cqw;--f:87cqh;--w:min(27cqw,55cqh)}[data-bq-big]>.c{--x:50cqw;--f:94cqh;--w:min(32cqw,60cqh)}
[data-bq-big][data-n="2"]>.l{--x:24cqw}[data-bq-big][data-n="2"]>.c{--x:60cqw}[data-bq-big="join"]>.c{--w:min(36cqw,64cqh);--f:97cqh} /* 横は、跳ねても頭が板に届かない大きさ */
[data-bq-big] b{position:absolute;inset:0;display:block;transform-origin:50% 100%}[data-bq-big] b>*{display:block;width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%;translate:none!important}
[data-bq-big] .sh{position:absolute;left:11%;right:11%;bottom:-4.5%;height:12%;border-radius:50%;background:radial-gradient(closest-side,#1a0f06b8,#1a0f0670 55%,#1a0f0600)}
[data-bq-big] .dust{position:absolute;left:0;right:0;bottom:-5%;height:13%;opacity:0;background:radial-gradient(closest-side,#fff1d2,#fff1d200) 0 100%/34% 100% no-repeat,radial-gradient(closest-side,#fff1d2,#fff1d200) 100% 100%/34% 100% no-repeat}
[data-bq-big="three"]>span{--t:calc(${BEAT_QUEST_BIG_HOP}ms + var(--i)*${BEAT_QUEST_BIG_STEP}ms)}
[data-bq-big="three"]>span b{animation:bqbHop .56s var(--t) both}[data-bq-big="three"]>span .sh{animation:bqbSh .56s var(--t) both}[data-bq-big="three"]>span .dust{animation:bqbDust .42s calc(var(--t) + ${BEAT_QUEST_BIG_LAND}ms) both}
[data-bq-big] em{position:absolute;left:50%;top:0;translate:-50% -88%;padding:6px 18px 8px;background:none;border-image:url(images/ui/beat-quest-battle/battle-foe-note.png) 24 fill/12px/0 stretch;color:#4a2a12;font:900 clamp(20px,5.2cqmax,34px)/1.1 sans-serif;white-space:nowrap;filter:drop-shadow(0 3px 0 #5a3d22);opacity:0;animation:bqbTon .85s calc(var(--t) + ${BEAT_QUEST_BIG_LAND - 40}ms)}[data-bq-big] .r em{rotate:5deg}[data-bq-big] .l em{rotate:-6deg}
[data-bq-big="join"] .sign{animation-delay:1.05s}[data-bq-big="join"] .star{--s0:.66;--y0:-14%}[data-bq-big="join"][data-cont] .star{--s0:.92;--y0:-2%}
[data-bq-big="join"] .star b{animation:bqbLeap .95s .1s both,bqbCheer .5s 2.05s}[data-bq-big="join"] .star .sh{animation:bqbLeapSh .95s .1s both}[data-bq-big="join"] .star .dust{animation:bqbDust .5s .88s both}
[data-bq-big="join"]>span:not(.star) b{animation:bqbCheer .5s calc(1.05s + var(--i)*.14s),bqbCheer .5s 2.05s}
[data-bq-big] .ray{position:absolute;--w:max(150cqw,150cqh);width:var(--w);height:var(--w);left:calc(50cqw - var(--w)/2);top:calc(66cqh - var(--w)/2);background:repeating-conic-gradient(#fff0b4 0 7deg,#fff0b400 7deg 20deg);-webkit-mask:radial-gradient(closest-side,#0009 12%,#0004 42%,#0000 78%);mask:radial-gradient(closest-side,#0009 12%,#0004 42%,#0000 78%);clip-path:inset(0 0 50%);animation:bqbRay .4s .85s both}[data-bq-big][data-n="2"] .ray{left:calc(60cqw - var(--w)/2)}
[data-bq-big] .bits>i{position:absolute;left:var(--x);top:var(--y);width:11px;height:16px;background:var(--c);opacity:0;clip-path:polygon(0 0,100% 0,50% 100%);animation:bqbBit 1.7s calc(var(--land) + var(--d)) linear}[data-bq-big][data-wheat] .bits>i{height:15px;width:6px;clip-path:none;border-radius:60% 60% 50% 50%;background:#ffd75e;box-shadow:inset -2px 0 #c98a1e}
[data-bq-big] .sign{position:absolute;left:50cqw;top:max(var(--mh-sa-top,0px),0px);translate:-50% 0;padding-top:8px;transform-origin:50% -60px;animation:bqbSign .6s calc(var(--land) + .55s) both}
[data-bq-big] .sign::before,[data-bq-big] .sign::after{content:"";position:absolute;top:-80px;height:102px;width:5px;border-radius:3px;background:repeating-linear-gradient(160deg,#d9b173 0 4px,#8a5f30 4px 7px)}[data-bq-big] .sign::before{left:16%}[data-bq-big] .sign::after{right:16%}
[data-bq-big] .sign p{position:relative;margin:0;padding:12px;display:flex;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 28 fill/18px/0 stretch;filter:drop-shadow(0 5px 0 #1d1108) drop-shadow(0 8px 8px #0007)}
[data-bq-big] .sign p::before{content:"";position:absolute;inset:9px 11px;border-image:url(images/ui/beat-quest-battle/battle-foe-note.png) 24 fill/12px/0 stretch}
[data-bq-big] .sign span{position:relative;color:#3a210f;font:900 min(25px,3.9cqw)/1.35 sans-serif;white-space:nowrap;letter-spacing:.02em}[data-bq-big] .sign span:first-child{padding-left:16px}[data-bq-big] .sign span:last-child{padding-right:16px}[data-bq-big="join"] .sign span:first-child{color:#a32a1c}
@container (max-aspect-ratio:1/1){
[data-bq-big] .pic{--v:.9;--g:90cqh}[data-bq-big][data-wheat] .pic{--v:.9}
[data-bq-big]>.l{--x:27cqw;--f:67cqh;--w:min(54cqw,32cqh)}[data-bq-big]>.r{--x:73cqw;--f:67cqh;--w:min(54cqw,32cqh)}[data-bq-big]>.c{--x:50cqw;--f:88cqh;--w:min(70cqw,42cqh)}
[data-bq-big="join"]>.c{--w:min(80cqw,46cqh);--f:90cqh}[data-bq-big][data-n="2"]>.l{--x:24cqw;--f:73cqh}[data-bq-big][data-n="2"]>.c{--x:63cqw;--w:min(74cqw,44cqh)}
[data-bq-big] .sign{padding-top:calc(5cqh + 14px)}[data-bq-big] .sign::before,[data-bq-big] .sign::after{height:calc(5cqh + 100px)}
[data-bq-big] .sign p{flex-direction:column;align-items:center;padding:20px 14px 22px}[data-bq-big] .sign p>span{padding:0 20px!important;font-size:min(27px,6.9cqw)}[data-bq-big="three"] .sign p>span{font-size:min(24px,6.1cqw)}[data-bq-big="join"] .sign p>span:first-child{font-size:min(38px,calc(74cqw/var(--n)))}
}
@keyframes bqbIn{from{opacity:0}}@keyframes bqbGold{from{-webkit-mask-size:0 0;mask-size:0 0}}@keyframes bqbRay{from{opacity:0}}
@keyframes bqbSway{0%{opacity:1;transform:none}18%{transform:skewX(-2.2deg)}42%{transform:skewX(1.7deg)}64%{transform:skewX(-1.1deg)}84%{transform:skewX(.5deg)}100%{opacity:1;transform:none}}
@keyframes bqbHop{0%{transform:none;animation-timing-function:ease-out}16%{transform:scale(1.1,.84);animation-timing-function:cubic-bezier(.2,.6,.5,1)}44%{transform:translateY(-30%) scale(.95,1.06);animation-timing-function:cubic-bezier(.5,0,.8,.5)}70%{transform:none}80%{transform:scale(1.12,.84)}100%{transform:none}}
@keyframes bqbSh{0%,16%,70%,100%{transform:none;opacity:1}44%{transform:scale(.66);opacity:.55}}
@keyframes bqbDust{0%{opacity:.95;transform:scale(.5,.7)}100%{opacity:0;transform:scale(1.35,1.5) translateY(-14%)}}
@keyframes bqbTon{0%{opacity:0;transform:scale(1.7)}10%{opacity:1;transform:scale(.94)}16%,72%{opacity:1;transform:none}100%{opacity:0;transform:translateY(-16%)}}
@keyframes bqbLeap{0%{transform:translateY(var(--y0)) scale(var(--s0));animation-timing-function:ease-out}20%{transform:translateY(var(--y0)) scale(calc(var(--s0)*1.1),calc(var(--s0)*.84));animation-timing-function:cubic-bezier(.2,.6,.5,1)}56%{transform:translateY(-46%) scale(.86,.94);animation-timing-function:cubic-bezier(.5,0,.8,.5)}82%{transform:none}89%{transform:scale(1.13,.82)}100%{transform:none}}
@keyframes bqbLeapSh{0%,20%{transform:translateY(calc(var(--y0)*8)) scale(var(--s0))}56%{transform:scale(.5);opacity:.5}82%,100%{transform:none}}
@keyframes bqbCheer{0%,100%{transform:none}14%{transform:scale(1.06,.9)}48%{transform:translateY(-11%) scale(.97,1.04)}82%{transform:scale(1.06,.92)}}
@keyframes bqbBit{0%{opacity:0;transform:translate(0,18cqh) rotate(var(--r))}14%{opacity:1}30%{transform:translate(2cqw,0) rotate(calc(var(--r) + 160deg))}80%{opacity:1}100%{opacity:0;transform:translate(9cqw,24cqh) rotate(calc(var(--r) + 560deg))}}
@keyframes bqbSign{0%{transform:translateY(-110%)}52%{transform:translateY(7px) rotate(-1.4deg)}74%{transform:translateY(-3px) rotate(.9deg)}100%{transform:none}}
@media(prefers-reduced-motion:reduce){[data-bq-big],[data-bq-big] *,[data-bq-big] .sign{animation:none!important}}
`;
