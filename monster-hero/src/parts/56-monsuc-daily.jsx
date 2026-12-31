// ===== モンヒロサクセスの「ふだんの出来事・助手の日々」の場面(2027-01-01。どの話も同じ庭に立つだけだったので、話に合う場所・物・しぐさを1話ずつ割り当てる) =====
//   表 MSX_DAY に無い話は、いままでの庭のまま(56-monhero-success-main.jsx の MsxEvent)。計画と残り: docs/progress/monsuc-dekigoto-1231/README.md
//   場所の絵の敷き方・寝姿・立ち位置は 56-monsuc-care.jsx の部品。見せるだけで、台本・効き目・確率・保存には触らない
//   1行 = [場所, 助手の顔, モンスターのしぐさ, 足し(dim … 夜の暗さ / stars … 窓の星)]。q … 選ぶ前 / a・b … 選んだ後 / z … 選択肢の無い話の後
//   場所 bed は寝床で眠る姿 / 助手の顔が空なら助手は出ない / しぐさ: look 見上げる・shake 飛び起きる・pace うろうろ・nuzz すり寄る・pose 決めポーズ・joy・tired・calm
const MSX_DAY = Object.freeze({
  'ev.daily.night': { q: ['rest', 'troubled', 'look', 'dim'], a: ['bed', 'normal'], b: ['rest', 'excited', 'joy', 'dim stars'] },
  'ev.daily.dream': { q: ['rest', 'troubled', 'shake', 'dim'], a: ['bed', 'normal'], b: ['bed', 'normal'] },
  'ev.daily.map': { q: ['asa', 'surprise', 'look'], z: ['asa', 'excited', 'joy'] },
  'ev.daily.mirror': { q: ['asa', 'happy', 'pose'], a: ['asa', 'excited', 'joy'], b: ['asa', 'normal', 'pose'] },
  'ev.self.clingy': { q: ['asa', 'happy', 'nuzz'], a: ['asa', 'excited', 'nuzz'] },
  'ev.body.injury': { q: ['asa', 'troubled', 'tired'], a: ['bed', 'normal'], b: ['asa', 'troubled', 'calm'] },
  'ev.body.runaway': { q: ['asa', 'troubled', 'tired'], a: ['play', 'excited', 'joy'], b: ['asa', 'normal', 'look'] },
  'ev.body.healed': { q: ['play', 'excited', 'joy'], z: ['play', 'happy', 'joy'] },
  'ev.cup.eve': { q: ['rest', 'normal', 'pace', 'dim'], a: ['bed', 'normal'], b: ['rest', 'excited', 'pose', 'dim'] },
  'scn.mua.uq.call': { q: ['rest', '', 'look', 'dim'], a: ['rest', '', 'joy', 'dim stars'], b: ['bed', ''] },
  'scn.atsu.uq.notes': { q: ['rest', 'normal', 'calm', 'dim'], a: ['rest', 'excited', 'look', 'dim'], b: ['rest', 'happy', 'calm', 'dim'] },
});
const msxDayOf = (id, c) => { const d = typeof MsxCarePic === 'function' && MSX_DAY[id]; return d ? (c == null ? d.q : d[c] || d.z || d.q) : null; };
// 選んだ答え(a・b)は、結果の台本の名前「話の id.a」から分かる(保存に項目を足さない)
const msxDayPick = (id, scenes) => (scenes || []).map((x) => (typeof x === 'string' && x.startsWith(`${id}.`) ? x.slice(id.length + 1).split('.')[0] : '')).find((x) => /^[a-c]$/.test(x)) || 'z';
function MsxDayStage({ run, id, c }) {
  const s = run.s, d = msxDayOf(id, c) || MSX_DAY[id].q, [at, face, pose, more = ''] = d, bed = at === 'bed', calm = typeof msxFxCalm === 'function' && msxFxCalm();
  const root = useRef(null), [box, setBox] = useState(null);
  // 吹き出しの上に人が立つ高さを測る(台詞の長さで変わる)
  React.useLayoutEffect(() => {
    const e = root.current, t = e && e.parentElement.querySelector(':scope>.v-talk'); if (!e) return undefined;
    const fit = () => { const w = e.clientWidth, h = e.clientHeight, up = Math.max(60, h - (t ? t.offsetHeight + 8 : 0)); if (w && h) setBox((b) => (b && b.w === w && b.h === h && b.up === up ? b : { w, h, up })); };
    fit(); if (typeof ResizeObserver !== 'function') return undefined; const ob = new ResizeObserver(fit); ob.observe(e); if (t) ob.observe(t); return () => ob.disconnect();
  }, []);
  const art = <MscMyMon sp={s.species} colors={run.colors}/>, fh = box ? Math.max(box.up, 190) : 0; // 背の低い画面では、足もとを吹き出しに隠して顔を見せる
  const who = bed && !face ? null : face ? <MsxEnAid key={`${at}${face}`} aid={s.aid} face={face} how={face === 'excited' ? 'hop' : 'stand'}/> : null;
  return (
    <div ref={root} className={`care day at-${at} on${calm ? ' calm' : ''}${face ? '' : ' solo'}${box && box.up < 175 ? ' short' : ''} ${more}`} style={box ? msxCarePos({ w: box.w, h: fh }, s.species, false) : undefined} data-msx-day={id} data-msx-day-at={at}><style>{MSX_EN_CSS}{MSX_CARE_CSS}{MSX_DAY_CSS}</style>
      <MsxCarePic key={at} k={bed ? 'rest' : at} box={box} mid={box ? Math.max(box.up, bed ? 110 : 150) * 0.56 : 0} near={bed}>{bed ? (way, w, h) => <MsxCareSleeper sp={s.species} art={art} way={way} w={w} h={h}/> : null}</MsxCarePic>
      {/dim/.test(more) || bed ? <i className="dk"/> : null}
      <div className="figs" style={{ height: fh }}>
        {who}{bed ? null : <div key={`${at}${pose}`} className={`en-mon ${pose}`}><i className="sd"/><div className="b" style={msxCareStand(s.species)}>{art}</div>{pose === 'tired' || pose === 'shake' ? <u className="swt a"/> : null}</div>}
      </div>
      {/stars/.test(more) && !calm && typeof MsxEnFx === 'function' ? <MsxEnFx bursts={[[200, 'spark', 0.5, 0.24, 30], [900, 'spark', 0.42, 0.2, 18], [1600, 'spark', 0.58, 0.22, 18]]}/> : null}
    </div>
  );
}
const MSX_DAY_CSS = `
.care.day .figs{position:absolute;left:0;right:0;top:0;z-index:3}.care.day .dk{z-index:2;opacity:.62;animation:none}.care.day.at-bed .dk{opacity:.8}
.care.day.on .zs{display:block}.care.day.at-bed .en-aid{left:var(--rx)}
.care.day .en-mon{height:54%}.care.day.solo .en-mon{left:50%;height:60%}
.care.day .en-mon.look .b{animation:dyLook 3.4s ease-in-out infinite}@keyframes dyLook{0%,100%{transform:none}30%,70%{transform:rotate(-5deg) translateY(-1.5%)}}
.care.day .en-mon.shake .b{animation:dyShake .16s linear 9 alternate,enTired 2.1s ease-in-out 1.5s infinite}@keyframes dyShake{from{transform:translateX(-2%) translateY(-5%)}to{transform:translateX(2%) translateY(-5%)}}
.care.day .en-mon.pace{animation:dyPace 4.4s ease-in-out infinite}.care.day .en-mon.pace .b{animation:dyStep .55s ease-in-out infinite}@keyframes dyPace{0%,100%{margin-left:7%}50%{margin-left:-9%}}@keyframes dyStep{0%,100%{transform:rotate(-2.5deg)}25%,75%{transform:translateY(-2.5%)}50%{transform:rotate(2.5deg)}}
.care.day .en-mon.nuzz{left:calc(var(--ax) + var(--u,3.7px)*31)}.care.day .en-mon.nuzz .b{animation:dyNuzz 1.5s ease-in-out infinite}@keyframes dyNuzz{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(-8deg) translateX(-3%) scale(1.02,.98)}}
.care.day .en-mon.pose .b{animation:dyPose 3.2s cubic-bezier(.3,1.4,.5,1) infinite}@keyframes dyPose{0%,18%{transform:none}24%,46%{transform:rotate(-9deg) scale(1.05)}52%,60%{transform:none}66%,90%{transform:rotate(9deg) translateY(-4%) scale(1.05)}100%{transform:none}}
.care.day.short .en-aid{left:55%;height:88%}.care.day.short.at-bed .en-aid{left:84%}.care.day.short .en-mon,.care.day.short .en-mon.nuzz{left:80%;height:78%;bottom:3%}.care.day.short.solo .en-mon{left:72%;height:96%}
.care.day.calm .en-mon.pace{margin-left:0}
`;
