// ===== モンサクの「あつ流アレンジ」(β3・r1204-008。決めた形: docs/progress/monsuc-aid-identity-2026-12-04/ の「決まったこと」) =====
// あつの育成だけ。はじめから3回、トレーニングの1回だけ「上がる3つの能力」を好きな3つに変える。計算は芯(data/monhero-success.js の ARRANGE・arrPick)。
//   3話で約束を選んだら、残りの最後の1回(約束の1枚)だけ、その札に来ていない編成の子を1人呼べる。
// β3 の切替(56-monsuc-beta.jsx の mh_monsuc_dbg_kiki_v1)が入で、あつで始めた育成だけが芯の印 ar3 を持つ。印の無い育成には何も出ない。
// 保存は芯の育成の記録(ar3・arrN)だけ。この部品は何も保存しない・公開の印は持たない。更新履歴・ヘルプには載せない(β3 を公開するときに書く)。
// 台詞はバトル部の台本(aid-b3.js の scn.atsu.arr.*)で出す。台本が読めないときだけ下の予備の文(MSX_ARR_LINES)。

// 予備の文(台本の正本 docs/progress/player-raise/script/aid-b3.js が先に出る)
const MSX_ARR_LINES = Object.freeze({
  'scn.atsu.arr.intro': 'トレーニングで上がる能力、決まった回数だけ俺が組み替えてやるよ。人がそろったトレーニングで使うと効くぞ笑',
  'scn.atsu.arr.pick': 'どれを伸ばしたい？ 押した順に、よく伸びるからな',
  'scn.atsu.arr.last': 'これが最後の組み替えだな。大事に使えよ笑',
  'scn.atsu.arr.call': '約束、覚えてるからな。来てないやつも1人、呼んでやるよ笑',
  'scn.atsu.arr.cap': 'そっちはもう仕上がってる。別のを伸ばそうぜ笑',
  'scn.atsu.arr.cut.s': '今日のメニュー、組み替えるぞ笑',
  'scn.atsu.arr.cut.m': 'いい人数そろってんな。今日のメニュー、組み替えるぞ笑',
  'scn.atsu.arr.cut.l': '全員そろった。こりゃ組み替えがいがあるわ笑',
  'scn.atsu.arr.cut.call': '約束の1枚だ。…おーい、こっち来い！ 全員で行くぞ！',
});
const MSX_ARR_NAME = 'あつ流アレンジ';
const MSX_ARR_ICON = '🔀';
const MSX_ARR_CUT_MS = 1200; // カットインの長さ(タップでとばせる)
const MSX_ARR_CUT_FAST_MS = 400; // 設定で動きを減らしているとき

// 印のある育成か(芯に入れ替えの口があって、育成が印 ar3 を持つ)
const msxArrOn = (s) => !!(s && s.ar3 === 1 && typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC && typeof msxSuc.SUC.arrLeft === 'function');
// その育成で使える回数(β4 で始めた育成は4回・前の版は3回)
const msxArrMaxOf = (s) => { const S = msxSuc && msxSuc.SUC; return S && typeof S.arrFor === 'function' ? S.arrFor(!!s && s.rankBeta === 4).max : 3; };
const msxArrLeft = (SUC, s) => (SUC && typeof SUC.arrLeft === 'function' ? SUC.arrLeft(s) : 0);
// 台詞: 台本(scn.atsu.arr.*)→ 予備の文の順。差しこみ({mon} など)は台本エンジンで埋める
const msxArrLine = (ctx, id) => {
  const l = typeof msxPickLine === 'function' ? msxPickLine(ctx || {}, id, { who: 'atsu' }) : null;
  if (l && l.t) return { t: l.t, e: l.e || 'normal' };
  const t = MSX_ARR_LINES[id] || '';
  return { t: typeof msxFill === 'function' ? msxFill(t, ctx || {}) : t, e: 'happy' };
};
// 札の人数でカットインの一言を変える
const msxArrCutId = (n, call) => (call ? 'scn.atsu.arr.cut.call' : n >= 5 ? 'scn.atsu.arr.cut.l' : n >= 4 ? 'scn.atsu.arr.cut.m' : 'scn.atsu.arr.cut.s');
// 助手ごとの見た目の枠(56-monsuc-aidlook.jsx)が、いまあつの画面で入っているか
const msxArrFrameOn = () => typeof msxAidLookCur !== 'undefined' && msxAidLookCur === 'atsu' && typeof MSX_AIDX_UI !== 'undefined';
const msxArrReduced = () => { try { return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };

const MSX_ARR_CSS = `
.msx .msx-arr-bar{display:flex;align-items:center;gap:6px;margin:4px 8px 0;padding:6px 8px;border-radius:12px;background:rgba(15,23,42,.72);border:1px solid rgba(251,191,36,.55);color:#fde68a;font-size:12px;font-weight:700}
.msx .msx-arr-bar button{border:0;border-radius:10px;padding:6px 10px;font-weight:800;font-size:12px;cursor:pointer}
.msx .msx-arr-bar .go{background:linear-gradient(180deg,#fbbf24,#f59e0b);color:#3b2600;flex:1 1 auto;text-align:left}
.msx .msx-arr-bar .go[disabled]{filter:grayscale(1);opacity:.55;cursor:default}
.msx .msx-arr-bar .x{background:rgba(255,255,255,.14);color:#fff}
.msx .msx-arr-bar .on{flex:1 1 auto;color:#fff}
.msx .msx-arr-sheet{position:fixed;inset:0;z-index:9500;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;background:rgba(2,6,23,.55)}
.msx .msx-arr-sheet .pn{width:100%;max-width:520px;box-sizing:border-box;background:#0f172a;border-top:2px solid #fbbf24;border-radius:16px 16px 0 0;padding:10px 12px calc(12px + env(safe-area-inset-bottom));color:#fff;max-height:86%;overflow:auto}
.msx .msx-arr-sheet .hd{font-weight:900;font-size:15px;color:#fde68a;margin-bottom:6px}
.msx .msx-arr-sheet .sub{font-size:11px;color:#cbd5e1;margin:2px 0 6px}
.msx .msx-arr-sheet .now{display:flex;flex-wrap:wrap;gap:6px;font-size:12px;margin:4px 0 8px}
.msx .msx-arr-sheet .now span{background:rgba(255,255,255,.08);border-radius:8px;padding:3px 7px}
.msx .msx-arr-sheet .now b{color:#86efac}
.msx .msx-arr-sheet .st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.msx .msx-arr-sheet .st button{position:relative;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;border-radius:12px;padding:9px 4px;font-weight:800;font-size:13px;cursor:pointer}
.msx .msx-arr-sheet .st button.sel{border-color:#fbbf24;background:rgba(251,191,36,.18)}
.msx .msx-arr-sheet .st button.cap{opacity:.45}
.msx .msx-arr-sheet .st i.no{position:absolute;top:-6px;left:-4px;width:20px;height:20px;border-radius:50%;background:#f59e0b;color:#1f1300;font-style:normal;font-size:12px;line-height:20px}
.msx .msx-arr-sheet .st small{display:block;font-size:11px;color:#86efac;font-weight:700;min-height:14px}
.msx .msx-arr-sheet .warn{font-size:11px;color:#fca5a5;margin-top:4px;min-height:14px}
.msx .msx-arr-sheet .cl{margin-top:8px;padding:6px;border-radius:10px;background:rgba(251,191,36,.08);border:1px dashed rgba(251,191,36,.5)}
.msx .msx-arr-sheet .cl .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.msx .msx-arr-sheet .cl button{border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#fff;border-radius:10px;padding:5px 8px;font-size:12px;cursor:pointer}
.msx .msx-arr-sheet .cl button.sel{border-color:#fbbf24;background:rgba(251,191,36,.22)}
.msx .msx-arr-sheet .arr-ft{display:flex;gap:8px;margin-top:10px}
.msx .msx-arr-sheet .arr-ft button{flex:1;border:0;border-radius:12px;padding:11px 6px;font-weight:900;font-size:14px;cursor:pointer}
.msx .msx-arr-sheet .arr-ft .ok{background:linear-gradient(180deg,#fbbf24,#f59e0b);color:#3b2600}
.msx .msx-arr-sheet .arr-ft .ok[disabled]{filter:grayscale(1);opacity:.5;cursor:default}
.msx .msx-arr-sheet .arr-ft .ng{background:rgba(255,255,255,.12);color:#fff}
.msx .msx-arr-cut{position:fixed;inset:0;z-index:9510;display:flex;align-items:center;justify-content:center;background:linear-gradient(100deg,rgba(15,23,42,.0) 0%,rgba(15,23,42,.82) 18%,rgba(120,53,15,.85) 50%,rgba(15,23,42,.82) 82%,rgba(15,23,42,0) 100%);cursor:pointer;animation:msxArrCutIn .18s ease-out}
.msx .msx-arr-cut .in{display:flex;align-items:center;gap:10px;padding:0 14px;animation:msxArrSlide .28s ease-out}
.msx .msx-arr-cut img{width:84px;height:84px;object-fit:contain;filter:drop-shadow(0 4px 10px rgba(0,0,0,.5))}
.msx .msx-arr-cut .tx{color:#fff}
.msx .msx-arr-cut .nm{font-size:22px;font-weight:900;color:#fde68a;letter-spacing:.04em;text-shadow:0 2px 0 #92400e}
.msx .msx-arr-cut .ln{font-size:13px;font-weight:700;margin-top:2px}
.msx .msx-arr-mark{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:8px;background:#f59e0b;color:#1f1300;font-size:11px;font-weight:900;vertical-align:middle}
@keyframes msxArrCutIn{from{opacity:0}to{opacity:1}}
@keyframes msxArrSlide{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.msx .msx-arr-cut,.msx .msx-arr-cut .in{animation:none}}
`;
let msxArrCssDone = false;
const msxArrEnsureCss = () => {
  if (msxArrCssDone || typeof document === 'undefined') return;
  msxArrCssDone = true;
  const el = document.createElement('style'); el.setAttribute('data-msx-arr-css', '1'); el.textContent = MSX_ARR_CSS; document.head.appendChild(el);
};

// トレーニングを選ぶ画面の帯: 「🔀 あつ流アレンジ(のこりN)」/選んだあとは「アレンジ中: ちから → かしこさ → 命中 ✕」
function MsxArrBar({ SUC, s, pick, onOpen, onClear }) {
  msxArrEnsureCss();
  if (!msxArrOn(s)) return null;
  if (msxArrFrameOn()) return null; // 助手ごとの見た目(56-monsuc-aidlook.jsx)が入なら、枠の帯とボタン(下の MSX_AIDX_UI.atsu)に寄せる
  const left = msxArrLeft(SUC, s);
  if (pick) {
    return <div className="msx-arr-bar" data-msx-arr-bar="on"><span className="on">{MSX_ARR_ICON} アレンジ中: {pick.arr.map((k) => MSX_STAT_NAME[k]).join(' → ')}{Number.isInteger(pick.call) ? ' ・1人呼ぶ' : ''}</span>
      <button type="button" className="x" data-msx-arr-edit onClick={onOpen}>変える</button><button type="button" className="x" data-msx-arr-clear onClick={onClear}>✕</button></div>;
  }
  return <div className="msx-arr-bar" data-msx-arr-bar={left > 0 ? 'ready' : 'empty'}>
    <button type="button" className="go" disabled={left <= 0} data-msx-arr-open onClick={onOpen}>{MSX_ARR_ICON} {MSX_ARR_NAME}{left > 0 ? `(残り${left}回)` : '(使い切った)'}</button>
  </div>;
}

// 育成の画面の札「🔀 アレンジ 残り2回」/「使い切った」(助手ごとの見た目の枠が入なら、枠の帯の★と字に寄せるので出さない・r1205-017)
function MsxArrChip({ s }) {
  if (!msxArrOn(s) || msxArrFrameOn()) return null;
  const left = msxArrLeft(msxSuc.SUC, s);
  return <span className={`v-chip${left > 0 ? '' : ' dim'}`} data-msx-arr-chip={left}>{MSX_ARR_ICON} アレンジ {left > 0 ? `残り${left}回` : '使い切った'}</span>;
}

// 入れ替えの札: 能力を押した順に 1・2・3。見込みの数字はその場で芯の preview から出す。やめれば減らない
function MsxArrSheet({ SUC, s, stat, card, ctx, init, onOk, onClose, onClear }) {
  msxArrEnsureCss();
  const [order, setOrder] = useState(() => (init && Array.isArray(init.arr) ? init.arr.slice(0, 3) : []));
  const [call, setCall] = useState(() => (init && Number.isInteger(init.call) ? init.call : null));
  if (!msxArrOn(s) || !card) return null;
  const left = msxArrLeft(SUC, s);
  const callOk = typeof SUC.arrCallOk === 'function' && SUC.arrCallOk(s);
  const team = Array.isArray(s.team) ? s.team : [];
  const outs = callOk ? team.map((m, i) => i).filter((i) => team[i] && !card.members.includes(i)) : [];
  const capOf = (k) => (typeof SUC.statCapOf === 'function' ? SUC.statCapOf(s, k) : 999);
  const capped = (k) => Number(s.stats[k]) >= capOf(k);
  const base = SUC.preview(s, { kind: 'train', stat });
  const pv = order.length === 3 ? SUC.preview(s, { kind: 'train', stat, arr: order, ...(Number.isInteger(call) ? { call } : {}) }) : null;
  const press = (k) => { if (order.includes(k)) setOrder(order.filter((x) => x !== k)); else if (order.length < 3) setOrder([...order, k]); };
  const warn = order.some(capped);
  const head = callOk ? msxArrLine(ctx, 'scn.atsu.arr.call') : left === 1 ? msxArrLine(ctx, 'scn.atsu.arr.last') : msxArrLine(ctx, s.arrN ? 'scn.atsu.arr.pick' : 'scn.atsu.arr.intro');
  const gainTx = (g) => Object.entries(g || {}).filter(([, v]) => v).map(([k, v]) => <span key={k}><MsxA2Stat k={k} sp=""/> <b>+{v}</b></span>);
  return (
    <div className="msx-arr-sheet" data-msx-arr-sheet onClick={onClose}>
      <div className="pn" onClick={(e) => e.stopPropagation()}>
        <div className="hd">{MSX_ARR_ICON} {MSX_ARR_NAME}<small style={{ marginLeft: 8, color: '#cbd5e1', fontSize: 11 }}>残り {left} 回</small></div>
        {typeof MsxSay === 'function' && head.t ? <MsxSay aid="atsu" ex={head.e} text={head.t}/> : null}
        <div className="sub">いま上がる能力({MSX_STAT_NAME[stat]}のトレーニング)</div>
        <div className="now" data-msx-arr-base>{base ? gainTx(base.gain) : null}</div>
        <div className="sub">伸ばしたい順に3つ押す。1つ目が1番伸びる</div>
        <div className="st">
          {MSX_STATS.map((k) => { const i = order.indexOf(k); return (
            <button type="button" key={k} className={`${i >= 0 ? 'sel' : ''}${capped(k) ? ' cap' : ''}`} data-msx-arr-stat={k} onClick={() => press(k)}>
              {i >= 0 ? <i className="no">{i + 1}</i> : null}<MsxA2Stat k={k}/><small>{pv && pv.gain[k] ? `+${pv.gain[k]}` : capped(k) ? 'もう上限' : ''}</small></button>); })}
        </div>
        <div className="warn" data-msx-arr-warn={warn ? 'cap' : ''}>{warn ? msxArrLine(ctx, 'scn.atsu.arr.cap').t : ''}</div>
        {callOk && outs.length ? <div className="cl" data-msx-arr-call>
          <div className="sub" style={{ margin: 0 }}>約束の1枚: 来ていない仲間を1人、このトレーニングへ呼べる</div>
          <div className="row">{outs.map((i) => <button type="button" key={i} className={call === i ? 'sel' : ''} data-msx-arr-call-pick={i} onClick={() => setCall(call === i ? null : i)}>{msxMemberName(team[i])}</button>)}</div>
        </div> : null}
        <div className="arr-ft">
          <button type="button" className="ng" data-msx-arr-cancel onClick={onClose}>やめる</button>
          {init && typeof onClear === 'function' ? <button type="button" className="ng" data-msx-arr-off onClick={onClear}>外す</button> : null}
          <button type="button" className="ok" disabled={order.length !== 3} data-msx-arr-ok onClick={() => onOk({ arr: order.slice(), ...(Number.isInteger(call) ? { call } : {}) })}>これでいく</button>
        </div>
      </div>
    </div>
  );
}

// 決めたあとのカットイン(短く・タップでとばせる。動きを減らす設定では短く)
// お話の結果に足す一言(β3・あつの育成だけ。表示だけで何も変えない・保存しない)。台本はバトル部 aid-b3.js
//   1話: 仕組みの紹介(turn.aid.atsu.intro・行を順に全部)/ 2・3話: 選び方ごとの一言(scn.atsu.arr.ep<話>.<a|b>)
//   4話のいい結末: アレンジを使い切って入ったら「仲間が客席にそろう」追加の文(scn.atsu.arr.end4・資料 §19-6)
function MsxArrStory({ s, picked, ep, ctx }) {
  if (!msxArrOn(s) || !picked) return null;
  const se = typeof msxSuc !== 'undefined' && msxSuc ? msxSuc.script : null;
  const evOf = (id) => { try { return se && typeof se.event === 'function' ? se.event(id, { ...(ctx || {}), aid: 'atsu' }) : null; } catch (_) { return null; } };
  const max = msxArrMaxOf(s);
  const used = Math.round(Number(s.arrN) || 0);
  const evId = ep === 1 ? 'turn.aid.atsu.intro' : ep === 4 && s.storyEnd === 'good' && used >= max ? 'scn.atsu.arr.end4' : null;
  if (evId) {
    const ev = evOf(evId);
    if (!ev || !ev.lines || !ev.lines.length) return null;
    return <div className="v-log" data-msx-arr-story={ep === 1 ? 'intro' : 'end4'}>{MSX_ARR_ICON} <b className="ga">{ep === 1 ? `${msxAidName('atsu')}の${MSX_ARR_NAME}` : msxAidName('atsu')}</b>{ev.lines.map((l, i) => <div key={i}>{l.who === 'narr' ? l.t : `「${l.t}」`}</div>)}</div>;
  }
  const c = picked.arc === 'a' || picked.arc === 'b' ? picked.arc : '';
  if ((ep !== 2 && ep !== 3) || !c) return null;
  const t = msxArrLine(ctx, `scn.atsu.arr.ep${ep}.${c}`).t;
  return t ? <div className="v-log" data-msx-arr-story={`ep${ep}`}>{MSX_ARR_ICON} <b className="ga">{msxAidName('atsu')}</b>「{t}」</div> : null;
}

function MsxArrCutin({ s, n, call, ctx, onDone }) {
  msxArrEnsureCss();
  const doneRef = useRef(false);
  const finish = () => { if (doneRef.current) return; doneRef.current = true; onDone(); };
  useEffect(() => { const t = setTimeout(finish, msxArrReduced() ? MSX_ARR_CUT_FAST_MS : MSX_ARR_CUT_MS); return () => clearTimeout(t); }, []);
  const l = msxArrLine(ctx, msxArrCutId(n, call));
  return (
    <div className="msx-arr-cut" data-msx-arr-cut onClick={finish}>
      <div className="in">{typeof msxFace === 'function' ? <img src={msxFace('atsu', l.e === 'normal' ? 'happy' : l.e)} alt=""/> : null}
        <div className="tx"><div className="nm">{MSX_ARR_ICON} {MSX_ARR_NAME}</div><div className="ln">{l.t}</div></div></div>
    </div>
  );
}

// 助手ごとの見た目の枠(56-monsuc-aidlook.jsx の MSX_AIDX_UI)への登録。枠が入のときは、上の帯の代わりにこちらが出る
//   gauge … 残りの回数を ★3つで(灯っている数 = 残り)/ button … トレーニングの下の列の「🔀 アレンジ」(押すと能力を選ぶ札を開く)
//   ctx は トレーニングの画面の { run, setRun, stat, card, doAct, setArrOpen, arrOn }(56-monhero-success-main.jsx)
if (typeof MSX_AIDX_UI !== 'undefined') {
  MSX_AIDX_UI.atsu = {
    gauge: (s) => {
      if (!msxArrOn(s)) return null;
      const left = msxArrLeft(msxSuc.SUC, s);
      // 残りの回数を字でも出す。使い切ったら「使い切った」(r1205-017 社長「あつアレンジの回数制限ってわかりやすく出てる？」)
      return { kind: 'pips', n: left, max: msxArrMaxOf(s), label: 'アレンジ', ready: left > 0, note: left > 0 ? `残り${left}回` : '使い切った', mini: '使い切った' };
    },
    button: (s, v, ctx) => {
      if (!msxArrOn(s) || !ctx || !ctx.card || typeof ctx.setArrOpen !== 'function') return null;
      const left = msxArrLeft(msxSuc.SUC, s);
      return { label: left <= 0 && !ctx.arrOn ? `${MSX_ARR_ICON} 使い切った` : `${MSX_ARR_ICON} アレンジ(${left})`, name: MSX_ARR_NAME, sub: left > 0 ? `残り${left}回` : '使い切った', mark: '組替', on: !!ctx.arrOn, disabled: left <= 0 && !ctx.arrOn, onPress: () => ctx.setArrOpen(true) };
    },
  };
}
