// ===== モンヒロサクセスの「休む・遊ぶ・通院」の場面(2026-12-31。3つとも同じ庭に立つだけだったので、場所と道具と助手のいる場面に分ける) =====
//   休む … 助手の部屋のベッドで眠る(消灯)→ 朝になって起きる。起き方は、休めたかどうか(o.rest)で変わる / 遊ぶ … 牧場で助手とボール遊び / 通院 … 診察の部屋で薬をもらい、元気になる
//   部屋・ベッド・掛け布団は助手ライフの絵(images/life-room)。ボール・かばん・薬は自作の立体(tools/success/ending-props)。助手の全身と光の粒は 56-monsuc-ending.jsx の部品
//   見せるだけ。回復の計算・保存には触らない。動きを減らす設定では、最後の姿だけを出す
const MSX_CARE_ROOM = Object.freeze({ imageDir: 'images/life-room' });
const MSX_CARE_ART = Object.freeze({ farm: 'images/story-bg/monsuc_farm.webp', room: 'images/story-bg/bq_room.jpg', ball: 'images/success/care/ball.webp', bag: 'images/success/care/bag.webp', med: 'images/success/care/med.webp' });
const msxCareOn = (o) => !!o && ['rest', 'play', 'clinic'].includes(o.kind) && typeof MsxEnAid === 'function';
const msxCareRoom = (aid, n) => `${MSX_CARE_ROOM.imageDir}/${['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'].includes(aid) ? aid : 'mua'}-${n}.webp`;
const MSX_CARE_FX = { rest: [[0, 'spark', 0.42, 0.5, 40]], clinic: [[0, 'spark', 0.66, 0.55, 44]] };
function MsxCareScene({ run, o }) {
  const s = run.s, k = o.kind, calm = typeof msxFxCalm === 'function' && msxFxCalm(), [on, setOn] = useState(calm || k === 'play');
  useEffect(() => { if (on) return undefined; const t = setTimeout(() => setOn(true), k === 'rest' ? 2100 : 1500); return () => clearTimeout(t); }, []);
  useEffect(() => { if (k === 'rest') ['tate-day', 'bed-day'].forEach((n) => { const i = new Image(); i.src = msxCareRoom(s.aid, n); }); }, []); // 朝の絵を、眠っている間に読んでおく
  const poor = k === 'rest' && o.rest === 'poor', great = k === 'rest' && o.rest === 'great', art = <MscMyMon sp={s.species} colors={run.colors}/>;
  const mon = (pose, cls = '') => <div className={`en-mon ${pose} ${cls}`}><i className="sd"/><div className="b">{art}</div>{pose === 'tired' ? <><u className="swt a"/><u className="swt b"/></> : null}</div>;
  return (
    <div className={`care ${k} ${on ? 'on' : 'pre'}${calm ? ' calm' : ''}${poor ? ' poor' : ''}`} data-msx-care={k} data-msx-care-step={on ? 'after' : 'before'}><style>{MSX_EN_CSS}{MSX_CARE_CSS}</style>
      {k === 'rest' ? <>
        <img className="rm" src={msxCareRoom(s.aid, 'tate-sleep')} alt=""/><img className="rm day" src={msxCareRoom(s.aid, 'tate-day')} alt=""/>
        <MsxEnAid key={on ? 'd' : 'n'} aid={s.aid} face={!on ? 'normal' : poor ? 'troubled' : great ? 'excited' : 'happy'} how={on && great ? 'hop' : 'stand'}/>
        <div className="bed"><img className="bd" src={msxCareRoom(s.aid, on ? 'bed-day' : 'bed-night')} alt=""/>{on ? null : <><div className="zz"><div>{art}</div></div><img className="qu" src={msxCareRoom(s.aid, 'quilt-night')} alt=""/><b className="z a">Z</b><b className="z b">Z</b><b className="z c">Z</b></>}</div>
        {on ? mon(poor ? 'tired' : 'joy', 'up') : null}
      </> : null}
      {k === 'play' ? <><img className="rm far" src={MSX_CARE_ART.farm} alt=""/><MsxEnAid aid={s.aid} face="excited" how="hop"/>{mon('joy')}<div className="bx" aria-hidden="true"><div className="by"><img src={MSX_CARE_ART.ball} alt=""/></div><i/></div></> : null}
      {k === 'clinic' ? <><img className="rm" src={MSX_CARE_ART.room} alt=""/><MsxEnAid key={on ? 'd' : 'n'} aid={s.aid} face={on ? 'happy' : 'troubled'} how="stand"/>{mon(on ? 'joy' : 'tired')}<img className="bag" src={MSX_CARE_ART.bag} alt=""/>{on ? null : <img className="med" src={MSX_CARE_ART.med} alt=""/>}</> : null}
      {on && !calm && !poor && MSX_CARE_FX[k] && typeof MsxEnFx === 'function' ? <MsxEnFx bursts={MSX_CARE_FX[k]}/> : null}
    </div>
  );
}
const MSX_CARE_CSS = `
.v-scene>.care{position:absolute;inset:0;overflow:hidden;isolation:isolate}.care .rm{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 100%}.care .rm.far{object-position:50% 78%}.care .rm.day{opacity:0;transition:opacity .9s ease-in-out}.care.on .rm.day{opacity:1}
.care::after{content:'';position:absolute;left:0;right:0;top:0;height:34%;background:linear-gradient(#0b0716a0,#0b071600);z-index:1}
.care .en-aid{left:2%;bottom:5%;height:72%}.care .en-aid.hop img{animation:enHop 1.5s ease-in-out .2s infinite}
.care .en-mon{left:68%;bottom:5%;height:52%}
/* 休む */
.care.rest .en-aid{left:auto;right:1%;bottom:16%;height:66%;z-index:1}.care .bed{position:absolute;left:2%;bottom:3%;height:50%;aspect-ratio:660/500;z-index:2}.care .bed .bd{position:absolute;inset:0;width:100%;height:100%}
.care.pre.rest .en-aid img{filter:brightness(.62) saturate(.85)}.care .bed .zz{position:absolute;left:9%;bottom:14%;width:62%;aspect-ratio:1;animation:caBr 2.6s ease-in-out infinite}.care .bed .zz>div{position:absolute;inset:0;transform:rotate(-86deg);filter:brightness(.72) saturate(.85)}.care .bed .zz :is(img,canvas){position:absolute;inset:0;width:100%!important;height:100%!important;object-fit:contain}
.care .bed .qu{position:absolute;left:29%;bottom:16%;width:68%;height:auto;animation:caBr 2.6s ease-in-out .15s infinite;transform-origin:50% 100%}@keyframes caBr{0%,100%{transform:none}50%{transform:scaleY(1.035)}}
.care .bed .z{position:absolute;left:26%;top:8%;font:900 26px/1 "Arial Black",sans-serif;font-style:italic;color:#fff;-webkit-text-stroke:5px #3a2a7a;paint-order:stroke fill;animation:caZ 2.4s ease-out infinite;opacity:0}.care .bed .z.b{animation-delay:.8s;font-size:32px}.care .bed .z.c{animation-delay:1.6s;font-size:20px}@keyframes caZ{0%{opacity:0;transform:translate(0,20px) scale(.5)}25%{opacity:1}100%{opacity:0;transform:translate(34px,-46px) scale(1.15)}}
.care .en-mon.up{left:38%;bottom:2%;height:54%;animation:caUp .5s cubic-bezier(.3,1.3,.5,1) both}@keyframes caUp{from{opacity:0;transform:translateX(-50%) translateY(-24%) scale(.9)}to{opacity:1;transform:translateX(-50%)}}
/* 遊ぶ: ボールの横の動き(bx)と、上下の弾み(by)を分ける */
.care.play .en-mon .b{animation:enJoy 1.24s ease-in-out .62s infinite}.care .bx{position:absolute;z-index:4;left:30%;bottom:20%;width:34%;height:0;animation:caX 1.24s linear infinite alternate}@keyframes caX{from{transform:translateX(0)}to{transform:translateX(82%)}}
.care .by{position:absolute;left:0;bottom:0;width:58px;height:58px;margin-left:-29px;animation:caY 1.24s cubic-bezier(.2,.65,.45,1) infinite alternate}.care .by img{display:block;width:100%;height:100%;animation:enSpin 2.1s linear infinite}@keyframes caY{0%{transform:translateY(0)}50%{transform:translateY(-118px)}100%{transform:translateY(0)}}
/* 通院 */
.care .bag{position:absolute;z-index:4;left:37%;bottom:2%;width:24%}.care .med{position:absolute;z-index:5;left:30%;bottom:40%;width:11%;animation:caMed 1.35s cubic-bezier(.4,0,.5,1) .25s both}@keyframes caMed{0%{opacity:0;transform:translateY(20px) scale(.6)}25%{opacity:1;transform:none}55%{transform:translate(0,-10px)}90%{opacity:1;transform:translate(260%,-10px) rotate(-58deg)}100%{opacity:0;transform:translate(270%,0) rotate(-70deg) scale(.7)}}
@media (prefers-reduced-motion:reduce){.care *{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}}
`;
