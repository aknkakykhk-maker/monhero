// ===== モンサク β3 助手の独自の仕組みの画面: みゅあ「✨ キラキラ声援」・きき「🔥 一撃入魂」(r1204-008 追記1〜3・資料 docs/progress/monsuc-aid-identity-2026-12-04 §1・§8・§10・§18) =====
// 何も保存しない(数は芯の ax3 と、act の out.ax・preview の ax だけ)。芯の育成が ax3 を持つとき(β3 の切替が入で始めた育成)だけ出る。公開の印は持たない。
// 更新履歴・ヘルプには載せない(β3 の試し・既定は切)
//   MsxAxChip({ s })                 … メインの場面の札「📣 エール 7」(みゅあ)/「🔥 一撃入魂 できる」(きき)
//   MsxAxToggle({ s, pv, on, set })  … トレーニングを選ぶ画面の切り替え(押すと次のトレーニングで声援・一撃)
//   MsxAxCutin({ run, o, ctx, onDone }) … トレーニングの場面の直前に1回。タップでとばせる
//       みゅあ=画面の端から上半身がすべり込む・大きな吹き出し「いっけぇー!」・紙ふぶきと色の帯
//       きき  =画面が一瞬暗く止まる →「……」→ 衝撃の線と「一撃だけ、でつ」
//   msxAxMs(o)                       … 長さ: ふつう 1.2秒・その育成ではじめて 2.5秒・設定の軽さ「軽め/最軽量」や端末の「動きを減らす」は 0.4秒(吹き出しと札だけ)
//   MsxAxResTag({ o })               … 結果の場面の札「✨ 声援 ×1.5」「🔥 一撃 ×2.4」
//   MsxAxStory({ s, picked, ep, ctx }) … 助手のお話(1〜4話)の結果に、選び方で変わった効き方の一言
//   msxAxLine(ctx, aid, key)         … 台本。バトル部の台本(aid-b3.js)の場面 → ax3.<助手>.<場面> → 予備の文 MSX_AX_LINES
// 絵: いまは立ち絵(msxBody・育成を始めたときの服)の上半分を切り出して仮に使う。専用の「応援」「構え」の上半身は報告の「要る絵」へ

// 予備の文(台本が読めないときだけ。台本の ax3.<助手>.<場面>・turn.aid.* が先に出る)。{mon} は育てる子の名前
const MSX_AX_LINES = Object.freeze({
  mua: Object.freeze({
    cut: 'いっけぇー!',
    cut3a: 'すぅー…はぁー…。いっけぇー!',
    cut3b: 'お守りパワー! いっけぇー!',
    voice: '両手を口にあてて…いっけぇー!',
    first: 'エールがたまったら、ここぞってときに全力で声援するね! まぢで伸びるから!',
    ready: 'エール満タン! いつでも声援いけるよ!',
    stop: 'うぅ…いまはちょっと声が出ないかも。休んだり遊んだりして、元気になったらまたためよ',
    ep1: '{mon}の好きなこと、分かってきた! 声援にも気持ちがのりそう!',
    ep2: '張り切りすぎは注意…だけど、そのぶんエールはいっぱい!',
    ep3: 'お守り(深呼吸)のおかげで、声援がもっと届く気がする!',
    end4: '最後の声援、ちゃんと届いたよね…! {mon}、ありがと!',
  }),
  kiki: Object.freeze({
    cut: '一撃だけ、でつ',
    first: '体力が満ちてるときなら、一本に全部のせられまつ。そのあとは、ちゃんと休みましょ',
    ready: '体力、満ちてまつ。一撃、いけまつ',
    short: '一撃は、体力が満ちてから…でつ。いまは休みましょ',
    rest: '次の一撃のために、今日は休みましょ',
    ep1: 'あの岩を思い出しまつ。一撃の重さが、少し変わりまつた',
    ep2: '攻めも守りも、一本にのせるやり方がありまつ',
    ep3: 'もう、ためらいまつん。押し切りまつ',
    end4: 'あの岩の続き…ちゃんと、割れまつた',
  }),
});
// バトル部の台本(#8710・docs/progress/player-raise/script/aid-b3.js)の場面。ここに無い物は ax3.<助手>.<場面> → 仮の文の順
const MSX_AX_SCN = Object.freeze({
  mua: Object.freeze({ cut: 'turn.aid.mua.cheer', voice: 'turn.aid.mua.fx.voice', cut3a: 'turn.aid.mua.fx.breath', cut3b: 'turn.aid.mua.fx.omamori', first: 'turn.aid.mua.first', ready: 'turn.aid.mua.gain', stop: 'turn.aid.mua.nogain', intro: 'turn.aid.mua.intro' }),
  kiki: Object.freeze({ cut: 'turn.aid.kiki.cut', first: 'turn.aid.kiki.pick', ready: 'turn.aid.kiki.pick', short: 'turn.aid.kiki.lowhp', rest: 'turn.aid.kiki.rest', intro: 'turn.aid.kiki.intro' }),
});
const msxAxLine = (ctx, aid, key) => {
  const sc = (MSX_AX_SCN[aid] || {})[key];
  for (const scene of [sc, `ax3.${aid}.${key}`]) {
    if (!scene) continue;
    const got = typeof msxPickLine === 'function' ? msxPickLine(ctx || {}, scene, { who: aid }) : null;
    if (got && got.t) return got.t;
  }
  const t = (MSX_AX_LINES[aid] || {})[key] || '';
  return typeof msxFill === 'function' ? msxFill(t, ctx || {}) : t;
};
const MSX_AX_NAME = Object.freeze({ mua: Object.freeze({ ico: '✨', name: 'キラキラ声援', short: '声援', col: '#f472b6' }), kiki: Object.freeze({ ico: '🔥', name: '一撃入魂', short: '一撃', col: '#ef4444' }) });
const msxAxOn = (s) => !!(s && s.ax3 && typeof s.ax3 === 'object' && MSX_AX_NAME[s.aid]);
// 助手ごとの見た目(#8714・56-monsuc-aidlook.jsx)が入っているか。入のときは、札と切り替えの代わりに枠のゲージと切り札のボタンを使う(320幅で押す物が3つ並ばない)
const msxAxLookOn = (s) => { try { return typeof msxAidLookCur !== 'undefined' && !!msxAidLookCur && !!s && msxAidLookCur === s.aid; } catch (_) { return false; } };
const msxAxShort = () => (typeof msxTfxOpt === 'function' ? msxTfxOpt().lite : (typeof msxFxCalm === 'function' && msxFxCalm()));
const msxAxMs = (o) => (msxAxShort() ? 400 : o && o.ax && o.ax.first ? 2500 : 1200);
// 話の段ごとのカットインの違い(資料 §8: 3話の前=声だけ/3話 a=深呼吸してから/3話 b=お守りが光る)
const msxAxStage = (s) => { const c = s && s.ax3 && typeof s.ax3.c === 'string' ? s.ax3.c.charAt(2) : ''; return c === 'a' ? 'ep3a' : c === 'b' ? 'ep3b' : 'pre'; };

const MSX_AX_CSS = `
.msx .msx-axchip{background:linear-gradient(90deg,#831843,#db2777);border-color:#fbcfe8}
.msx .msx-axchip.kiki{background:linear-gradient(90deg,#450a0a,#b91c1c);border-color:#fecaca}
.msx .msx-axchip.dim{opacity:.72;filter:saturate(.5)}
.msx .msx-axchip.rdy{box-shadow:0 0 0 1px #fff,0 0 10px #f9a8d4;animation:msxAxPulse 1.4s ease-in-out infinite}
.msx .msx-axchip.kiki.rdy{box-shadow:0 0 0 1px #fff,0 0 10px #f87171}
.msx .msx-axtg{min-width:96px;flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:12px;border:2px solid #f9a8d4;background:#3b0a24;color:#fce7f3;font-weight:900;font-size:13px;line-height:1.15;padding:4px 8px;min-height:44px}
.msx .msx-axtg small{font-size:10px;font-weight:700;opacity:.9}
.msx .msx-axtg.kiki{border-color:#fca5a5;background:#3a0808;color:#fee2e2}
.msx .msx-axtg.on{background:linear-gradient(135deg,#db2777,#f59e0b);color:#fff;border-color:#fff;box-shadow:0 0 12px #f9a8d4}
.msx .msx-axtg.kiki.on{background:linear-gradient(135deg,#7f1d1d,#ef4444);box-shadow:0 0 12px #f87171}
.msx .msx-axtg:disabled{opacity:.5;filter:grayscale(.6)}
.msx .msx-ax{position:absolute;inset:0;z-index:30;overflow:hidden;cursor:pointer}
.msx .msx-ax .bg{position:absolute;inset:0;background:radial-gradient(circle at 70% 40%,#fdf2f8cc,#f472b6aa 40%,#831843dd);animation:msxAxIn .25s ease-out both}
.msx .msx-ax .band{position:absolute;left:-10%;right:-10%;top:12%;height:22%;transform:rotate(-8deg);background:repeating-linear-gradient(90deg,#f472b6 0 18px,#fde047 18px 36px,#67e8f9 36px 54px);opacity:.85;animation:msxAxBand .5s ease-out both}
.msx .msx-ax .band b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;color:#fff;-webkit-text-stroke:5px #9d174d;paint-order:stroke fill;letter-spacing:2px;text-shadow:0 3px 0 #9d174d}
.msx .msx-ax .who{position:absolute;right:-4%;bottom:0;width:62%;height:78%;overflow:hidden;animation:msxAxSlide .38s cubic-bezier(.2,1.4,.4,1) both}
.msx .msx-ax .who img{position:absolute;left:0;top:0;width:100%;height:190%;object-fit:contain;object-position:center top;filter:drop-shadow(0 6px 8px #0007)}
.msx .msx-ax .bub{position:absolute;left:5%;top:40%;max-width:60%;background:#fff;color:#9d174d;border:3px solid #9d174d;border-radius:18px;padding:8px 12px;font-size:24px;font-weight:900;line-height:1.2;animation:msxAxPop .3s .18s cubic-bezier(.2,1.6,.4,1) both;box-shadow:0 4px 0 #9d174d}
.msx .msx-ax .bub small{display:block;font-size:12px;font-weight:700;color:#831843;margin-top:4px}
.msx .msx-ax .prop{position:absolute;right:48%;bottom:30%;font-size:40px;animation:msxAxPop .3s .1s both}
.msx .msx-ax .prop.glow{filter:drop-shadow(0 0 10px #fde047)}
.msx .msx-ax .cf{position:absolute;top:-8%;width:8px;height:12px;border-radius:2px;animation:msxAxFall 1.2s linear both}
.msx .msx-ax.kiki .bg{background:#000;opacity:.88;animation:msxAxDark .22s ease-out both}
.msx .msx-ax.kiki .lines{position:absolute;inset:-30%;background:repeating-conic-gradient(from 0deg at 50% 50%,#fff0 0deg 7deg,#fff 7deg 8deg,#fff0 8deg 15deg);opacity:0;animation:msxAxLines .5s var(--kd,.45s) ease-out both;-webkit-mask:radial-gradient(circle,#0000 22%,#000 48%);mask:radial-gradient(circle,#0000 22%,#000 48%)}
.msx .msx-ax.kiki .flash{position:absolute;inset:0;background:#fff;opacity:0;animation:msxAxFlash .3s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .who{left:-6%;right:auto;filter:brightness(.15);animation:msxAxKiki .5s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .dots{position:absolute;left:0;right:0;top:44%;text-align:center;color:#e5e7eb;font-size:22px;font-weight:700;letter-spacing:6px;animation:msxAxDots var(--kd,.45s) linear both}
.msx .msx-ax.kiki .dots{animation-fill-mode:forwards}
.msx .msx-ax.kiki .bub{left:auto;right:5%;color:#7f1d1d;border-color:#7f1d1d;box-shadow:0 4px 0 #7f1d1d;animation-delay:var(--kd,.45s)}
.msx .msx-ax.kiki .big{position:absolute;left:0;right:0;top:16%;text-align:center;font-size:44px;font-weight:900;color:#fff;-webkit-text-stroke:6px #7f1d1d;paint-order:stroke fill;text-shadow:0 4px 0 #7f1d1d,0 0 18px #f87171;animation:msxAxHit .4s var(--kd,.45s) cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-ax.short .band,.msx .msx-ax.short .who,.msx .msx-ax.short .cf,.msx .msx-ax.short .lines,.msx .msx-ax.short .dots,.msx .msx-ax.short .prop{display:none}
.msx .msx-ax.short{--kd:0s}
.msx .msx-axres{position:absolute;right:6px;top:44px;z-index:6;padding:3px 10px;border-radius:999px;font-weight:900;font-size:14px;color:#422006;background:linear-gradient(135deg,#fde047,#f59e0b);border:2px solid #fff;box-shadow:0 0 10px #fde047}
.msx .v-log b.gu.ax{color:#c2410c;background:linear-gradient(transparent 55%,#fde68a 55%);padding:0 2px}
.msx .v-log .msx-axmul{margin-left:6px;padding:0 6px;border-radius:6px;background:#f59e0b;color:#fff;font-size:11px;font-weight:900}
@media (max-width:359px){.msx .msx-axchip .v-chip-sub{display:none}.msx .msx-axtg{min-width:72px;font-size:12px}}
@keyframes msxAxPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
@keyframes msxAxIn{from{opacity:0}to{opacity:1}}
@keyframes msxAxBand{from{transform:rotate(-8deg) translateX(-110%)}to{transform:rotate(-8deg)}}
@keyframes msxAxSlide{from{transform:translateX(110%)}to{transform:none}}
@keyframes msxAxPop{from{opacity:0;transform:scale(.3)}to{opacity:1;transform:none}}
@keyframes msxAxFall{from{transform:translateY(0) rotate(0)}to{transform:translateY(130vh) rotate(720deg)}}
@keyframes msxAxDark{from{opacity:0}to{opacity:.88}}
@keyframes msxAxLines{0%{opacity:0;transform:scale(1.6)}30%{opacity:.95}100%{opacity:.55;transform:scale(1)}}
@keyframes msxAxFlash{0%{opacity:.9}100%{opacity:0}}
@keyframes msxAxKiki{0%{filter:brightness(.15);transform:translateX(-30%)}100%{filter:brightness(1);transform:none}}
@keyframes msxAxDots{0%{opacity:0}30%{opacity:1}85%{opacity:1}100%{opacity:0}}
@keyframes msxAxHit{from{opacity:0;transform:scale(2.4)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.msx .msx-ax *{animation-duration:.01s !important;animation-delay:0s !important}}
`;
let msxAxCssDone = false;
const msxAxEnsureCss = () => {
  if (msxAxCssDone || typeof document === 'undefined') return;
  msxAxCssDone = true;
  const el = document.createElement('style'); el.setAttribute('data-msx-ax-css', '1'); el.textContent = MSX_AX_CSS; document.head.appendChild(el);
};
// 声援・一撃が使えるか(芯の ax3Can。古い芯なら null)
const msxAxCan = (s) => { try { const SUC = msxSuc && msxSuc.SUC; return SUC && typeof SUC.ax3Can === 'function' ? SUC.ax3Can(s) : null; } catch (_) { return null; } };

function MsxAxChip({ s }) {
  if (!msxAxOn(s) || msxAxLookOn(s)) return null;
  msxAxEnsureCss();
  const can = msxAxCan(s); const N = MSX_AX_NAME[s.aid];
  // 小さい画面(幅360未満か高さ640未満)は1行だけ(2行目の字が欠け・名札に重なっていた・ミハリの指摘)
  let small = false; try { small = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640); } catch (_) { small = false; }
  if (small) {
    if (s.aid === 'mua') return <span className={`v-chip msx-axchip${can && can.ok ? ' rdy' : ''}${Number(s.stress) >= 60 ? ' dim' : ''}`} data-msx-ax-chip="mua">📣 {Math.round(Number(s.ax3.e) || 0)}{can && can.ok ? ' ✨' : ''}</span>;
    return <span className={`v-chip msx-axchip kiki${can && can.ok ? ' rdy' : ' dim'}`} data-msx-ax-chip="kiki">🔥{can && can.ok ? ' いけまつ' : ''}</span>;
  }
  if (s.aid === 'mua') {
    const e = Number.isFinite(Number(s.ax3.e)) ? Math.round(Number(s.ax3.e)) : 0; const need = can && can.need ? can.need : 5;
    const stop = Number(s.stress) >= 60;
    return <span className={`v-chip msx-axchip${can && can.ok ? ' rdy' : ''}${stop ? ' dim' : ''}`} data-msx-ax-chip="mua">📣 エール {e}<small className="v-chip-sub">{stop ? 'ストレスが高くて、いまはたまらない' : can && can.ok ? `${N.ico} ${N.name}ができる` : `あと${Math.max(0, need - e)}で ${N.name}`}</small></span>;
  }
  const line = can && can.line ? can.line : 90;
  return <span className={`v-chip msx-axchip kiki${can && can.ok ? ' rdy' : ' dim'}`} data-msx-ax-chip="kiki">{N.ico} {N.name}<small className="v-chip-sub">{can && can.ok ? 'いま使える' : `体力${line}から`}</small></span>;
}

function MsxAxToggle({ s, pv, on, set }) {
  if (!msxAxOn(s) || msxAxLookOn(s)) return null;
  msxAxEnsureCss();
  const N = MSX_AX_NAME[s.aid]; const can = pv && pv.ax ? pv.ax : msxAxCan(s);
  const ok = !!(can && can.ok);
  const sub = s.aid === 'mua'
    ? `エール ${Math.round(Number(s.ax3.e) || 0)}/${can && can.need ? can.need : 5}`
    : ok ? `伸び ×${pv && pv.ax && pv.ax.mul ? pv.ax.mul : 2.4}` : `体力${can && can.line ? can.line : 90}から`;
  return <button type="button" className={`msx-axtg${s.aid === 'kiki' ? ' kiki' : ''}${on && ok ? ' on' : ''}`} disabled={!ok} aria-pressed={!!(on && ok)} onClick={() => set(!on)} data-msx-ax-toggle={s.aid}>{N.ico} {N.name}<small>{on && ok ? 'ON' : sub}</small></button>;
}

function MsxAxCutin({ run, o, ctx, onDone }) {
  msxAxEnsureCss();
  const s = run.s; const aid = s.aid; const ms = msxAxMs(o); const short = ms <= 400;
  const done = React.useRef(false);
  const finish = () => { if (done.current) return; done.current = true; onDone(); };
  React.useEffect(() => { const id = setTimeout(finish, ms); return () => clearTimeout(id); }, []);
  // 音は既存の効果音を借りる(専用の応援の音は報告の「要る物」へ)
  if (typeof msxUseTimedSe === 'function') msxUseTimedSe(short ? [] : aid === 'mua' ? [['actTagJoin', 60], ['actTagSpark', 380]] : [['actGreatCharge', 0], ['actGreatBoom', 450], ['actHit', 470]], []);
  const first = !!(o && o.ax && o.ax.first);
  const firstLine = first && !short ? msxAxLine(ctx, aid, 'first') : '';
  const mul = o && o.ax && o.ax.mul ? o.ax.mul : aid === 'mua' ? 1.5 : 2.4;
  const ex = aid === 'mua' ? 'excited' : 'normal';
  const body = typeof msxBody === 'function' ? msxBody(aid, ex) : '';
  if (aid === 'kiki') {
    const kCut = msxAxLine(ctx, aid, 'cut'); // 画面の大きな文字と同じ文(「……一撃だけ、でつ」)なら小さい行は出さない
    return (<div className={`msx-ax kiki${short ? ' short' : ''}`} onClick={finish} data-msx-ax-cut="kiki" style={first && !short ? { '--kd': '.9s' } : undefined}>
      <span className="bg"/><span className="dots" aria-hidden="true">……</span><span className="lines" aria-hidden="true"/><span className="flash" aria-hidden="true"/>
      {body ? <div className="who"><img src={body} alt=""/></div> : null}
      <div className="big">🔥 一撃入魂</div>
      <div className="bub">一撃だけ、でつ{kCut && kCut.replace(/[…。、!！\s]/g, '') !== '一撃だけでつ' ? <small>{kCut}</small> : null}{firstLine ? <small>{firstLine}</small> : null}<small>主の能力の伸び ×{mul}</small></div>
    </div>);
  }
  const st = msxAxStage(s);
  const n = s.ax3 && Number.isFinite(Number(s.ax3.n)) ? Number(s.ax3.n) : 1;
  const say = msxAxLine(ctx, aid, st === 'ep3a' ? 'cut3a' : st === 'ep3b' ? 'cut3b' : n % 2 === 0 ? 'voice' : 'cut'); // 3話の前は「声だけ」と声援の一言を交互に
  const cols = ['#f472b6', '#fde047', '#67e8f9', '#a78bfa', '#fb7185', '#34d399'];
  return (<div className={`msx-ax mua${short ? ' short' : ''}`} onClick={finish} data-msx-ax-cut="mua">
    <span className="bg"/>
    <div className="band"><b>✨ キラキラ声援!</b></div>
    {body ? <div className="who"><img src={body} alt=""/></div> : null}
    <span className={`prop${st === 'ep3b' ? ' glow' : ''}`} aria-hidden="true">{st === 'ep3b' ? '🧿' : '📣'}</span>
    <div className="bub">いっけぇー!<small>{say}</small>{firstLine ? <small>{firstLine}</small> : null}<small>伸び ×{mul}・ストレスが増えない・失敗しにくい</small></div>
    {short ? null : Array.from({ length: 22 }, (_, i) => <i key={i} className="cf" style={{ left: `${(i * 37) % 100}%`, background: cols[i % cols.length], animationDelay: `${(i % 7) * 0.08}s`, animationDuration: `${0.9 + (i % 5) * 0.15}s` }}/>)}
  </div>);
}

function MsxAxResTag({ o }) {
  if (!o || !o.ax || !MSX_AX_NAME[o.ax.kind === 'yell' ? 'mua' : 'kiki']) return null;
  msxAxEnsureCss();
  const N = MSX_AX_NAME[o.ax.kind === 'yell' ? 'mua' : 'kiki'];
  return <div className="msx-axres msx-pop" data-msx-ax-res>{N.ico} {N.short} ×{o.ax.mul}</div>;
}

// 助手のお話の結果(56-monhero-success-main.jsx の MsxEvent)に足す一言。picked.ax3 … 芯の storyStep の out.ax3 / ax3End
function MsxAxStory({ s, picked, ep, ctx }) {
  if (!msxAxOn(s) || !picked) return null;
  const aid = s.aid; const N = MSX_AX_NAME[aid];
  const end = picked.ax3End === aid;
  const key = end ? 'end4' : Number.isInteger(ep) && ep >= 1 && ep <= 3 ? `ep${ep}` : null;
  if (!key) return null;
  // 選び方ごとの文(ax3.<助手>.ep1.a など)があればそちら。無ければ話ごとの文
  const c = picked.axc === 'a' || picked.axc === 'b' ? picked.axc : '';
  const byC = c && !end && typeof msxPickLine === 'function' ? msxPickLine(ctx || {}, `ax3.${aid}.${key}.${c}`, { who: aid }) : null;
  // 1話のあと(初回だけ)は、台本の仕組みの紹介(turn.aid.<助手>.intro・行を順に全部)
  if (key === 'ep1') {
    const se = typeof msxSuc !== 'undefined' && msxSuc ? msxSuc.script : null;
    let ev = null; try { ev = se && typeof se.event === 'function' ? se.event(MSX_AX_SCN[aid].intro, { ...(ctx || {}), aid }) : null; } catch (_) { ev = null; }
    if (ev && ev.lines && ev.lines.length) return <div className="v-log" data-msx-ax-story="intro">{N.ico} <b className="ga">{msxAidName(aid)}の{N.name}</b>{ev.lines.map((l, i) => <div key={i}>「{l.t}」</div>)}</div>;
  }
  const t = byC && byC.t ? byC.t : msxAxLine(ctx, aid, key);
  return t ? <div className="v-log" data-msx-ax-story={key}>{N.ico} <b className="ga">{msxAidName(aid)}</b>「{t}」{end && aid === 'mua' ? <><br/><small>エールが届いて、全部の能力が少し上がった</small></> : null}</div> : null;
}

// 休む・遊ぶの結果: みゅあのエール(たまった/ストレスでたまらない)・ききの休むの一言。{ say: { t, e }, note } か null
const msxAxCareSay = (ctx, s, o) => {
  if (!msxAxOn(s) || !o) return null;
  if (s.aid === 'mua' && o.ax3) {
    const got = o.ax3.earn > 0;
    return { say: { t: msxAxLine(ctx, 'mua', got ? 'ready' : 'stop'), e: got ? 'happy' : 'troubled' }, note: got ? `📣 エール +${o.ax3.earn}(いま ${o.ax3.e})` : '📣 ストレスが高くて、エールがたまらなかった' };
  }
  if (s.aid === 'kiki' && o.kind === 'rest') return { say: { t: msxAxLine(ctx, 'kiki', 'rest'), e: 'happy' }, note: null };
  return null;
};

// ---- 助手ごとの見た目の枠(#8714 の MSX_AIDX_UI)への登録(r1204-022 追記1・2) ----
//   ゲージ: みゅあ=エールの★(5でしるしが灯る・右に「いけるよ!」/「あと2」)・きき=体力の棒と「体力90」の白い線(越えると 🔥 が灯って「いけまつ」・下は「あと30」。「押せる」は使わない)
//   切り札のボタン: 押すと、いま選んでいるトレーニングを声援・一撃つきでする(切り替えの段は無い)。線の数は芯の ax3Can の値を読む
//   この部品は 56-monsuc-aidlook.jsx より後ろに並んでいる(parts.json)ので、ここで書き足せる
if (typeof MSX_AIDX_UI !== 'undefined' && MSX_AIDX_UI && typeof MSX_AIDX_UI === 'object') {
  const go = (ctx) => () => { if (ctx && ctx.card && typeof ctx.doAct === 'function') ctx.doAct({ kind: ctx.card.kind, stat: ctx.stat, ax: true }); };
  MSX_AIDX_UI.mua = {
    gauge: (s) => {
      if (!msxAxOn(s) || s.aid !== 'mua') return null;
      const can = msxAxCan(s); const need = can && can.need ? can.need : 5; const e = Math.round(Number(s.ax3.e) || 0);
      let small = false; try { small = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640); } catch (_) { small = false; } // 小さい画面は帯の中に入るので、★5つだと右で切れる → 棒にする
      return { kind: small ? 'bar' : 'pips', n: Math.min(e, need), max: need, label: 'エール', ready: e >= need, note: e >= need ? (e > need ? `いけるよ!(${e})` : 'いけるよ!') : Number(s.stress) >= 60 ? 'いまはたまらない' : `あと${need - e}` };
    },
    button: (s, v, ctx) => (msxAxOn(s) && s.aid === 'mua' ? { label: '✨ 声援', disabled: !(msxAxCan(s) || {}).ok || !(ctx && ctx.card), onPress: go(ctx) } : null),
  };
  MSX_AIDX_UI.kiki = {
    gauge: (s) => {
      if (!msxAxOn(s) || s.aid !== 'kiki') return null;
      const can = msxAxCan(s); const line = can && Number.isFinite(can.line) ? can.line : 90; const hp = Math.round(Number(s.hp) || 0); const mx = Math.max(1, Math.round(Number(s.hpMax) || 100));
      return { kind: 'bar', n: hp, max: mx, label: '入魂', line: Math.min(1, line / mx), ready: hp >= line, note: hp >= line ? 'いけまつ' : `あと${line - hp}` };
    },
    button: (s, v, ctx) => (msxAxOn(s) && s.aid === 'kiki' ? { label: '🔥 入魂', disabled: !(msxAxCan(s) || {}).ok || !(ctx && ctx.card), onPress: go(ctx) } : null),
  };
}
