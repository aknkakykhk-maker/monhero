// ===== モンサク β3 助手の独自の仕組みの画面: みゅあ「✨ キラキラ声援」・きき「🔥 一撃入魂」(r1204-008 追記1〜3・資料 docs/progress/monsuc-aid-identity-2026-12-04 §1・§8・§10・§18) =====
// 何も保存しない(数は芯の ax3 と、act の out.ax・preview の ax だけ)。芯の育成が ax3 を持つとき(β3 の切替が入で始めた育成)だけ出る。公開の印は持たない。
// 更新履歴・ヘルプには載せない(β3 の試し・既定は切)
//   MsxAxChip({ s })                 … メインの場面の札「📣 エール 7」(みゅあ)/「🔥 一撃入魂 できる」(きき)
//   MsxAxToggle({ s, pv, on, set })  … トレーニングを選ぶ画面の切り替え(押すと次のトレーニングで声援・一撃)
//   MsxAxCutin({ run, o, ctx, onDone }) … トレーニングの場面の直前に1回。タップでとばせる
//       みゅあ=画面の端から上半身がすべり込んで跳ねる・後ろで光の筋が回る・メガホンから声の波・✨★♥が舞う・大きな吹き出し「いっけぇー!」・紙ふぶきと色の帯
//       きき  =画面が一瞬暗く止まる →「……」と炎の気(火の粉が昇る)→ 閃光・星形の爆発・衝撃の輪・集中線・画面の揺れと「一撃だけ、でつ」
//   msxAxMs(o)                       … 長さ: ふつう 1.2秒・その育成ではじめて 2.5秒・設定の軽さ「軽め/最軽量」や端末の「動きを減らす」は 0.4秒(吹き出しと札だけ)
//   MsxAxResTag({ o })               … 結果の場面の札「✨ 声援 ×1.5」「🔥 一撃 ×1.95」
//   MsxAxStory({ s, picked, ep, ctx }) … 助手のお話(1〜4話)の結果に、選び方で変わった効き方の一言
//   msxAxLine(ctx, aid, key)         … 台本。バトル部の台本(aid-b3.js)の場面 → ax3.<助手>.<場面> → 予備の文 MSX_AX_LINES
// 絵: 立ち絵(msxBody・育成を始めたときの服)の表情の絵の上半分を切り出し、光・舞い・炎などは CSS と絵文字で重ねる(r1204-008 追記11 社長「今ある絵と音で仕上げる」・新しい絵は描かない)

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
  // あつ流アレンジの見せ場(演1・r1205-043)。吹き出しは決め台詞だけ(r1205-037)。その場の一言は結果の場面で(56-monsuc-atsuarr.jsx の cut.s/m/l/call)
  atsu: Object.freeze({
    cut: '型ってのは、崩してナンボだろ笑',
    cutFirst: '見とけよ。型ってのは、崩してナンボだ笑',
    cutCall: '約束の1枚だ。全員で行くぞ!',
  }),
});
// バトル部の台本(#8710・docs/progress/player-raise/script/aid-b3.js)の場面。ここに無い物は ax3.<助手>.<場面> → 仮の文の順
const MSX_AX_SCN = Object.freeze({
  mua: Object.freeze({ cut: 'turn.aid.mua.cheer', voice: 'turn.aid.mua.fx.voice', cut3a: 'turn.aid.mua.fx.breath', cut3b: 'turn.aid.mua.fx.omamori', first: 'turn.aid.mua.first', ready: 'turn.aid.mua.gain', stop: 'turn.aid.mua.nogain', intro: 'turn.aid.mua.intro' }),
  atsu: Object.freeze({ cut: 'scn.atsu.arr.kime', cutFirst: 'scn.atsu.arr.kime.first', cutCall: 'scn.atsu.arr.kime.call' }),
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
const MSX_AX_NAME = Object.freeze({ mua: Object.freeze({ ico: '✨', name: 'キラキラ声援', short: '声援', mark: '声援', col: '#f472b6' }), kiki: Object.freeze({ ico: '🔥', name: '一撃入魂', short: '一撃', mark: '入魂', col: '#ef4444' }) });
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
.msx .msx-ax{position:absolute;inset:0;z-index:30;overflow:hidden;cursor:pointer;contain:layout paint}
.msx .msx-ax .bg{position:absolute;inset:0;background:radial-gradient(circle at 70% 46%,#fdf2f8ee,#f472b6bb 38%,#831843ee);animation:msxAxIn .25s ease-out both}
.msx .msx-ax .rays{position:absolute;left:70%;top:52%;width:150vmax;height:150vmax;margin:-75vmax 0 0 -75vmax;background:repeating-conic-gradient(from 0deg,#fff6 0deg 9deg,#fff0 9deg 22deg);-webkit-mask:radial-gradient(circle,#000 8%,#0000 42%);mask:radial-gradient(circle,#000 8%,#0000 42%);animation:msxAxIn .3s ease-out both,msxAxSpin 6s linear infinite;will-change:transform}
.msx .msx-ax .band{position:absolute;left:-10%;right:-10%;top:10%;height:20%;transform:rotate(-8deg);background:repeating-linear-gradient(90deg,#f472b6 0 18px,#fde047 18px 36px,#67e8f9 36px 54px);opacity:.88;animation:msxAxBand .5s ease-out both;box-shadow:0 0 0 3px #fff,0 6px 0 3px #9d174d55}
.msx .msx-ax .band b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:34px;font-weight:900;color:#fff;-webkit-text-stroke:5px #9d174d;paint-order:stroke fill;letter-spacing:2px;text-shadow:0 3px 0 #9d174d;white-space:nowrap}
.msx .msx-ax .who{position:absolute;right:-4%;bottom:0;width:62%;height:78%;overflow:hidden;animation:msxAxSlide .38s cubic-bezier(.2,1.4,.4,1) both}
.msx .msx-ax .who img{position:absolute;left:0;top:0;width:100%;height:190%;object-fit:contain;object-position:center top;filter:drop-shadow(0 6px 8px #0007)}
.msx .msx-ax.mua .who img{filter:drop-shadow(0 0 6px #fff) drop-shadow(0 0 14px #f9a8d4);animation:msxAxHop .42s .38s ease-in-out 3 both;transform-origin:50% 60%}
.msx .msx-ax .bub{position:absolute;left:5%;top:40%;max-width:60%;background:#fff;color:#9d174d;border:3px solid #9d174d;border-radius:18px;padding:8px 12px;font-size:24px;font-weight:900;line-height:1.2;animation:msxAxPop .3s .18s cubic-bezier(.2,1.6,.4,1) both;box-shadow:0 4px 0 #9d174d;z-index:2}
.msx .msx-ax .bub small{display:block;font-size:12px;font-weight:700;color:#831843;margin-top:4px}
.msx .msx-ax .prop{position:absolute;right:36%;top:31%;font-size:40px;z-index:3;animation:msxAxPop .3s .1s both,msxAxShout .3s .4s ease-in-out 3;transform-origin:70% 60%}
.msx .msx-ax .prop.glow{filter:drop-shadow(0 0 10px #fde047)}
.msx .msx-ax .wave{position:absolute;right:calc(36% + 30px);top:calc(31% + 2px);width:46px;height:46px;border-radius:50%;border:4px solid #fff;border-right-color:#0000;border-bottom-color:#0000;transform:rotate(-45deg);filter:drop-shadow(0 0 4px #f472b6);opacity:0;animation:msxAxWave .7s var(--wd,.4s) ease-out both;z-index:2}
.msx .msx-ax .tw{position:absolute;font-style:normal;line-height:1;color:#fff;text-shadow:0 0 6px #fde047,0 0 12px #f472b6;opacity:0;animation:msxAxTw var(--td,1s) var(--tl,0s) ease-out both;will-change:transform,opacity}
.msx .msx-ax .cf{position:absolute;top:-8%;width:8px;height:12px;border-radius:2px;animation:msxAxFall 1.2s linear both}
.msx .msx-ax.kiki .bg{background:#000;opacity:.9;animation:msxAxDark .22s ease-out both}
.msx .msx-ax.kiki .shk{position:absolute;inset:-12px;animation:msxAxShake .36s var(--kd,.45s) linear both}
.msx .msx-ax.kiki .aura{position:absolute;left:-6%;bottom:-6%;width:66%;height:86%;border-radius:50% 50% 40% 40%;background:radial-gradient(ellipse at 50% 70%,#fde047cc,#f97316aa 30%,#dc262666 55%,#0000 72%);filter:blur(2px);opacity:0;animation:msxAxAura var(--kd,.45s) ease-in both,msxAxFlick .18s var(--kd,.45s) ease-in-out infinite alternate;transform-origin:50% 100%}
.msx .msx-ax.kiki .emb{position:absolute;bottom:4%;width:6px;height:6px;border-radius:50%;background:#fdba74;box-shadow:0 0 6px #f97316,0 0 10px #dc2626;opacity:0;animation:msxAxEmber .9s var(--ed,0s) ease-out infinite;will-change:transform,opacity}
.msx .msx-ax.kiki .lines{position:absolute;inset:-30%;background:repeating-conic-gradient(from 0deg at 50% 50%,#fff0 0deg 7deg,#fff 7deg 8deg,#fff0 8deg 15deg);opacity:0;animation:msxAxLines .5s var(--kd,.45s) ease-out both;-webkit-mask:radial-gradient(circle,#0000 22%,#000 48%);mask:radial-gradient(circle,#0000 22%,#000 48%)}
.msx .msx-ax.kiki .flash{position:absolute;inset:0;background:radial-gradient(circle at 34% 62%,#fff,#fde68a 40%,#fff 70%);opacity:0;animation:msxAxFlash .3s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .burst{position:absolute;left:34%;top:62%;width:120%;aspect-ratio:1;margin-left:-60%;margin-top:-60%;background:conic-gradient(from 10deg,#fde047,#f97316,#dc2626,#fde047,#f97316,#dc2626,#fde047);clip-path:polygon(50% 0,57% 36%,85% 15%,64% 43%,100% 50%,64% 57%,85% 85%,57% 64%,50% 100%,43% 64%,15% 85%,36% 57%,0 50%,36% 43%,15% 15%,43% 36%);opacity:0;animation:msxAxBurst .5s var(--kd,.45s) cubic-bezier(.1,.9,.3,1) both}
.msx .msx-ax.kiki .ring{position:absolute;left:34%;top:62%;width:60px;height:60px;margin:-30px 0 0 -30px;border-radius:50%;border:6px solid #fff;box-shadow:0 0 14px #f97316,inset 0 0 10px #f97316;opacity:0;animation:msxAxRing .55s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .who{left:-6%;right:auto;filter:brightness(.15);animation:msxAxKiki .5s var(--kd,.45s) ease-out both}
.msx .msx-ax.kiki .who img{filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 12px #ef4444)}
.msx .msx-ax.kiki .dots{position:absolute;left:0;right:0;top:44%;text-align:center;color:#e5e7eb;font-size:22px;font-weight:700;letter-spacing:6px;animation:msxAxDots var(--kd,.45s) linear both;z-index:2}
.msx .msx-ax.kiki .dots{animation-fill-mode:forwards}
.msx .msx-ax.kiki .bub{left:auto;right:5%;top:auto;bottom:6%;color:#7f1d1d;border-color:#7f1d1d;box-shadow:0 4px 0 #7f1d1d;animation-delay:var(--kd,.45s)}
.msx .msx-ax.kiki .big{position:absolute;left:0;right:0;top:9%;text-align:center;font-size:44px;font-weight:900;color:#fff;-webkit-text-stroke:6px #7f1d1d;paint-order:stroke fill;text-shadow:0 4px 0 #7f1d1d,0 0 18px #f87171;animation:msxAxHit .4s var(--kd,.45s) cubic-bezier(.2,1.6,.4,1) both;white-space:nowrap;z-index:2}
.msx .msx-ax.sm .band b{font-size:26px;-webkit-text-stroke:4px #9d174d}
.msx .msx-ax.sm .bub{top:34%;max-width:62%;font-size:17px;padding:5px 9px;border-radius:14px;border-width:2px}
.msx .msx-ax.sm .bub small{font-size:10px;margin-top:2px;line-height:1.25}
.msx .msx-ax.sm .prop{font-size:28px;top:auto;bottom:3%;right:3%}
.msx .msx-ax.sm .wave{display:none}
.msx .msx-ax.kiki.sm .big{font-size:32px;-webkit-text-stroke:5px #7f1d1d;top:5%}
.msx .msx-ax.kiki.sm .bub{top:auto;bottom:4%;max-width:60%}
.msx .msx-ax.short .band,.msx .msx-ax.short .who,.msx .msx-ax.short .cf,.msx .msx-ax.short .lines,.msx .msx-ax.short .dots,.msx .msx-ax.short .prop,.msx .msx-ax.short .rays,.msx .msx-ax.short .tw,.msx .msx-ax.short .wave,.msx .msx-ax.short .aura,.msx .msx-ax.short .emb,.msx .msx-ax.short .burst,.msx .msx-ax.short .ring{display:none}
.msx .msx-ax.short{--kd:0s}
.msx .msx-ax.short .shk{animation:none}
.msx .msx-axres{position:absolute;right:6px;top:44px;z-index:6;padding:3px 10px;border-radius:999px;font-weight:900;font-size:14px;color:#422006;background:linear-gradient(135deg,#fde047,#f59e0b);border:2px solid #fff;box-shadow:0 0 10px #fde047}
.msx .v-log b.gu.ax{color:#c2410c;background:linear-gradient(transparent 55%,#fde68a 55%);padding:0 2px}
.msx .v-log .msx-axmul{margin-left:6px;padding:0 6px;border-radius:6px;background:#f59e0b;color:#fff;font-size:11px;font-weight:900}
.msx .msx-ax.atsu .bg{background-color:#1c1410;background-image:linear-gradient(#fb923c33 1px,#0000 1px),linear-gradient(90deg,#fb923c33 1px,#0000 1px);background-size:22px 22px;animation:msxAxIn .2s ease-out both,msxAxGrid .8s linear infinite}
.msx .msx-ax.atsu .run{position:absolute;inset:0;background:repeating-linear-gradient(100deg,#0000 0 46px,#fdba7455 46px 49px,#0000 49px 120px);animation:msxAxRun .5s linear infinite;opacity:.8}
.msx .msx-ax.atsu .band{background:repeating-linear-gradient(90deg,#c2410c 0 22px,#1c1410 22px 26px);box-shadow:0 0 0 3px #fde68a,0 6px 0 3px #7c2d1255}
.msx .msx-ax.atsu .band b{-webkit-text-stroke:5px #7c2d12;text-shadow:0 3px 0 #7c2d12}
.msx .msx-ax.atsu .who img{filter:drop-shadow(0 6px 8px #0008) drop-shadow(0 0 10px #fb923c)}
.msx .msx-ax.atsu .bub{top:32%;max-width:58%;color:#7c2d12;border-color:#7c2d12;box-shadow:0 4px 0 #7c2d12;font-size:20px}
.msx .msx-ax.atsu .bub small{color:#9a3412}
.msx .msx-ax.atsu .cards{position:absolute;left:4%;right:30%;bottom:5%;display:flex;gap:6px;align-items:flex-end;z-index:3}
.msx .msx-ax.atsu .cd{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px;padding:6px 2px 5px;border-radius:12px;background:#fffbeb;border:2px solid #7c2d12;box-shadow:0 4px 0 #7c2d12;color:#7c2d12;font-weight:900;line-height:1.15;opacity:0;animation:msxAxStamp .32s var(--cd,.45s) cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-ax.atsu .cd .ic{font-size:20px}
.msx .msx-ax.atsu .cd b{font-size:13px;white-space:nowrap}
.msx .msx-ax.atsu .cd small{font-size:11px;font-weight:800;color:#c2410c}
.msx .msx-ax.atsu .cd i{position:absolute;margin:-14px 0 0 -30px;width:20px;height:20px;border-radius:50%;background:#c2410c;color:#fff;font-style:normal;font-size:11px;line-height:20px;text-align:center}
.msx .msx-ax.atsu .cd{position:relative}
.msx .msx-ax.atsu .side{position:absolute;left:4%;bottom:calc(5% + 78px);display:flex;gap:6px;z-index:3;opacity:0;animation:msxAxIn .25s var(--cd3,.85s) ease-out both}
.msx .msx-ax.atsu .side span{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 2px;border-radius:999px;background:#1c1410ee;border:1px solid #fdba74;color:#fff;font-size:11px;font-weight:800;white-space:nowrap}
.msx .msx-ax.atsu .side img{width:28px;height:28px;border-radius:50%;object-fit:cover;background:#fff2}
.msx .msx-ax.atsu .side i{display:inline-block;width:14px;height:6px;border-radius:2px;background:var(--bc);border:1px solid #0008}
.msx .msx-ax.atsu .call{position:absolute;right:36%;bottom:24%;width:76px;height:76px;z-index:4;opacity:0;animation:msxAxJump .4s var(--cd3,.85s) cubic-bezier(.2,1.6,.4,1) both}
.msx .msx-ax.atsu .call img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 4px 6px #0008)}
.msx .msx-ax.atsu .pips{position:absolute;right:4%;top:4%;z-index:4;display:flex;gap:2px;font-size:18px;color:#fde047;text-shadow:0 2px 0 #7c2d12}
.msx .msx-ax.atsu .pips .gone{animation:msxAxGone .4s var(--cd3,.85s) ease-in both}
.msx .msx-ax.atsu .pips .off{color:#57534e}
.msx .msx-ax.atsu.sm .band{top:3%;height:17%}
.msx .msx-ax.atsu.sm .band b{font-size:22px;-webkit-text-stroke:4px #7c2d12}
.msx .msx-ax.atsu.sm .bub{font-size:13px;top:25%;max-width:56%;padding:4px 8px}
.msx .msx-ax.atsu.sm .cards{left:3%;right:3%;bottom:4%;gap:4px}
.msx .msx-ax.atsu.sm .cd{flex-direction:row;justify-content:center;gap:3px;padding:4px 2px;border-radius:8px}
.msx .msx-ax.atsu.sm .cd .ic{font-size:13px}
.msx .msx-ax.atsu.sm .cd b{font-size:11px}
.msx .msx-ax.atsu.sm .cd small{font-size:10px}
.msx .msx-ax.atsu.sm .cd i{display:none}
.msx .msx-ax.atsu.sm .side{display:none}
.msx .msx-ax.atsu.sm .pips{font-size:14px}
.msx .msx-ax.atsu.short .run,.msx .msx-ax.atsu.short .side,.msx .msx-ax.atsu.short .call{display:none}
.msx .msx-ax.atsu.short .cd,.msx .msx-ax.atsu.short .pips .gone{animation:none;opacity:1}
.msx .msx-ax.atsu.short .cards{right:4%}
@keyframes msxAxGrid{to{background-position:0 22px,22px 0}}
@keyframes msxAxRun{from{background-position:0 0}to{background-position:-120px 0}}
@keyframes msxAxStamp{0%{opacity:0;transform:scale(1.8) rotate(-8deg)}100%{opacity:1;transform:none}}
@keyframes msxAxJump{0%{opacity:0;transform:translate(60px,40px) scale(.4)}100%{opacity:1;transform:none}}
@keyframes msxAxGone{0%{opacity:1;transform:none}100%{opacity:.25;transform:scale(.6)}}
@media (prefers-reduced-motion: reduce){.msx .msx-ax.atsu .bg,.msx .msx-ax.atsu .run{animation:none}}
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
@keyframes msxAxSpin{to{transform:rotate(360deg)}}
@keyframes msxAxHop{0%,100%{transform:none}40%{transform:translateY(-6%) rotate(-2deg)}70%{transform:translateY(1%) rotate(1deg)}}
@keyframes msxAxShout{0%,100%{transform:none}50%{transform:scale(1.18) rotate(-10deg)}}
@keyframes msxAxWave{0%{opacity:.95;transform:translateX(0) rotate(-45deg) scale(.5)}100%{opacity:0;transform:translateX(-44px) rotate(-45deg) scale(1.7)}}
@keyframes msxAxTw{0%{opacity:0;transform:translate(0,0) scale(.2) rotate(0)}25%{opacity:1;transform:translate(calc(var(--tx,0px)*.4),calc(var(--ty,0px)*.4)) scale(1.15) rotate(40deg)}100%{opacity:0;transform:translate(var(--tx,0px),var(--ty,0px)) scale(.6) rotate(140deg)}}
@keyframes msxAxShake{0%{transform:translate(0,0)}15%{transform:translate(-10px,6px)}30%{transform:translate(9px,-7px)}45%{transform:translate(-7px,-4px)}60%{transform:translate(6px,5px)}75%{transform:translate(-3px,2px)}100%{transform:none}}
@keyframes msxAxAura{0%{opacity:0;transform:scale(.6,.4)}100%{opacity:.95;transform:scale(1.05,1.1)}}
@keyframes msxAxFlick{from{filter:blur(2px) brightness(1)}to{filter:blur(3px) brightness(1.35)}}
@keyframes msxAxEmber{0%{opacity:0;transform:translate(0,0) scale(1)}20%{opacity:1}100%{opacity:0;transform:translate(var(--ex,0px),-170px) scale(.3)}}
@keyframes msxAxBurst{0%{opacity:1;transform:scale(.1) rotate(0)}60%{opacity:.95}100%{opacity:0;transform:scale(1) rotate(25deg)}}
@keyframes msxAxRing{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(5)}}
@media (prefers-reduced-motion: reduce){.msx .msx-ax *{animation-duration:.01s !important;animation-delay:0s !important;animation-iteration-count:1 !important}}
`;
let msxAxCssDone = false;
const msxAxEnsureCss = () => {
  if (typeof msxAxPreload === 'function') msxAxPreload(); // 声援・一撃の音のファイルを先に読んでおく(押してから読むと遅れる)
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

// 判子の札(ゲームらしいボタンの形・41-game-buttons.jsx の StampToggle・台帳 r1205-044)。入れると赤い判子「声援」「入魂」が押される。「ON」の字は書かない
//   助手ごとの見た目(56-monsuc-aidlook.jsx)が入っている育成でも同じ札を出す(前は枠の「✨ 声援」ボタンで、押すとすぐトレーニングした)
function MsxAxToggle({ s, pv, on, set }) {
  if (!msxAxOn(s)) return null;
  msxAxEnsureCss();
  const N = MSX_AX_NAME[s.aid]; const can = pv && pv.ax ? pv.ax : msxAxCan(s);
  const ok = !!(can && can.ok);
  const sub = s.aid === 'mua'
    ? `エール ${Math.round(Number(s.ax3.e) || 0)}/${can && can.need ? can.need : 5}`
    : ok ? `伸び ×${pv && pv.ax && pv.ax.mul ? pv.ax.mul : 2.4}` : `体力${can && can.line ? can.line : 90}から`;
  const face = typeof msxFace === 'function' ? msxFace(s.aid, 'normal') : null;
  const Stamp = typeof StampToggle === 'function' ? StampToggle : null;
  if (!Stamp) return <button type="button" className="msx-axtg" disabled={!ok} aria-pressed={!!(on && ok)} onClick={() => set(!on)} data-msx-ax-toggle={s.aid}>{N.name}<small>{sub}</small></button>;
  return <Stamp on={!!(on && ok)} onChange={(v) => set(!!v)} disabled={!ok} label={N.name} sub={sub} mark={N.mark}
    icon={face && typeof GameIcon === 'function' ? <GameIcon src={face} size={28} round/> : null} data-msx-ax-toggle={s.aid}/>;
}

// ---- 声援・一撃の音(r1204-008 追記11 社長「今ある絵と音で仕上げる」) ----
// 新しい音源は入れない。今ある効果音のファイル(事件簿の素材)と、トレーニングの決めの音(SuccessSound の場面 id)と、その場で作る溜めの音を重ねる。
//   大きさ: 400ms ごとの大きさの最大(画面で鳴らして効果音の口で測る)を、まわりの効果音(きらめき -24dB・爆発 -16dB)と同じ幅にそろえた
//     きらきら(love-shimmer)… +3dB で -21dB / 溜め(合成)… -24dB(はじめての回の長い溜めは -20dB) / ずしん(fall-heavy)… -8dB で -22dB・爆発の音と重ねて -15dB
//   とばした・カットインが終わったら、鳴り残り(きらきらは4秒ある)を0.3秒で消す。設定の軽さ「軽め/最軽量」・動きを減らすは鳴らさない(今までどおり)
const MSX_AX_FILE = Object.freeze({ shimmer: Object.freeze({ src: 'audio/se-xmas-love-shimmer.mp3', db: 3 }), heavy: Object.freeze({ src: 'audio/se-xmas-fall-heavy.mp3', db: -8 }) });
const MSX_AX_SND = Object.freeze({
  // [種類, 鳴らすミリ秒(kd = ききの溜めが終わって打つ瞬間)]
  mua: Object.freeze([['file', 'shimmer', 0], ['se', 'actTagSpark', 380]]),
  muaFirst: Object.freeze([['file', 'shimmer', 0], ['se', 'actTagSpark', 380], ['se', 'actTagSpark', 1500]]),
  kiki: Object.freeze([['swell', '', 0], ['file', 'heavy', 'kd'], ['se', 'actGreatBoom', 'kd']]),
  // あつ: 札を押す音 ×3(kd = 1枚目の札。2・3枚目は少しずつ後)
  atsu: Object.freeze([['se', 'actTagSpark', 'kd'], ['se', 'actTagSpark', 'kd2'], ['se', 'actGreatBoom', 'kd3']]),
});
let msxAxPreloaded = false;
const msxAxPreload = () => {
  if (msxAxPreloaded) return;
  try { if (typeof Audio_ !== 'undefined' && Audio_ && typeof Audio_.preloadSE === 'function' && Audio_.isEnabled && Audio_.isEnabled()) { msxAxPreloaded = true; Object.values(MSX_AX_FILE).forEach((f) => Audio_.preloadSE(f.src)); } } catch (_) { /* 読めなくても鳴らすときに読む */ }
};
// 溜めの音: 低い音がぐっと上がっていく + 風のような雑音がふくらむ(sec 秒で打つ瞬間に届く)。止める関数を返す
const msxAxSwell = (ctx, out, sec) => {
  const t = ctx.currentTime + 0.02; const end = t + Math.max(0.3, sec);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.6, end - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.06); g.connect(out);
  const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(70, t); o1.frequency.exponentialRampToValueAtTime(260, end);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(2400, end);
  const o1g = ctx.createGain(); o1g.gain.value = 0.3; o1.connect(lp).connect(o1g).connect(g);
  const len = Math.ceil(ctx.sampleRate * (end - t + 0.1)); const nb = ctx.createBuffer(1, len, ctx.sampleRate); const d = nb.getChannelData(0);
  let seed = 7; for (let i = 0; i < len; i += 1) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
  const ns = ctx.createBufferSource(); ns.buffer = nb; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2; bp.frequency.setValueAtTime(400, t); bp.frequency.exponentialRampToValueAtTime(3200, end);
  const ng = ctx.createGain(); ng.gain.value = 0.45; ns.connect(bp).connect(ng).connect(g);
  o1.start(t); ns.start(t); o1.stop(end + 0.1); ns.stop(end + 0.1);
  return () => { try { const n = ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), n); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.12); o1.stop(n + 0.15); ns.stop(n + 0.15); } catch (_) { /* もう止まっている */ } };
};
// カットインのあいだ鳴らす。消える(とばす・終わる)と、まだ鳴っていない音を捨て、鳴っている音を小さくして止める
const msxAxUseSound = (key, kdMs) => {
  React.useEffect(() => {
    const list = MSX_AX_SND[key];
    if (!list || typeof SuccessSound === 'undefined' || !SuccessSound.isActive()) return undefined;
    let gone = false; const timers = []; const stops = [];
    const at = (w) => (w === 'kd' ? kdMs : w === 'kd2' ? kdMs * 1.4 : w === 'kd3' ? kdMs * 1.8 : Number(w) || 0);
    list.forEach(([kind, id, w]) => {
      const fire = () => {
        if (gone) return;
        try {
          if (kind === 'se') { SuccessSound.se(id); return; }
          if (typeof Audio_ === 'undefined' || !Audio_) return;
          if (kind === 'file' && MSX_AX_FILE[id] && typeof Audio_.fgPlaySeFile === 'function') {
            const f = MSX_AX_FILE[id];
            Promise.resolve(Audio_.fgPlaySeFile(f.src, f.db ? { db: f.db } : undefined)).then((h) => { if (!h) return; if (gone) h.stop(0.3); else stops.push(() => h.stop(0.3)); }).catch(() => {});
          } else if (kind === 'swell' && typeof Audio_.nvSynthOut === 'function') {
            Promise.resolve(Audio_.nvSynthOut('se')).then((o) => { if (!o || !o.ctx || !o.out || gone) return; stops.push(msxAxSwell(o.ctx, o.out, kdMs / 1000)); }).catch(() => {});
          }
        } catch (_) { /* 鳴らせなくても演出は続ける */ }
      };
      const ms = Math.max(0, at(w)); if (ms > 0) timers.push(setTimeout(fire, ms)); else fire();
    });
    return () => { gone = true; timers.forEach(clearTimeout); stops.forEach((f) => { try { f(); } catch (_) { /* 止めそこねても次へ */ } }); };
  }, []);
};

function MsxAxCutin({ run, o, ctx, onDone }) {
  msxAxEnsureCss();
  const s = run.s; const aid = s.aid; const arrOnly = aid === 'atsu' && o && o.arrange && !o.ax; // あつ流アレンジの見せ場(演1)
  const ms = arrOnly ? (msxAxShort() ? 400 : Number(s.arrN) === 1 ? 2500 : 1200) : msxAxMs(o); const short = ms <= 400;
  const done = React.useRef(false);
  const finish = () => { if (done.current) return; done.current = true; onDone(); };
  React.useEffect(() => { const id = setTimeout(finish, ms); return () => clearTimeout(id); }, []);
  const first = arrOnly ? Number(s.arrN) === 1 : !!(o && o.ax && o.ax.first);
  const kdMs = arrOnly ? (first && !short ? 600 : 300) : first && !short ? 900 : 450; // ききの溜めの長さ(CSS の --kd と同じ)・あつは1枚目の札を押す時
  // 一新(56-monsuc-btfx.jsx・公開の印 MONSUC_FX_RENEW_PUBLIC_RELEASE)が出ているときは、絵文字のかわりにエフェクト・録音の音にする。あつの見せ場は今のまま
  let sm0 = false; try { sm0 = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640); } catch (_) { sm0 = false; }
  const rn = !arrOnly && typeof msbAxFx === 'function' ? msbAxFx(aid, { short, sm: sm0, kdMs: first && !short ? 900 : 450, first }) : null;
  msxAxUseSound(short || rn ? '' : arrOnly ? 'atsu' : aid === 'kiki' ? 'kiki' : first ? 'muaFirst' : 'mua', kdMs);
  if (typeof useMsbAxSound === 'function') useMsbAxSound(rn ? rn.sounds : null);
  // 小さい画面(幅360未満か高さ640未満)は字を小さく・吹き出しの行を減らす(320×568 で場面からはみ出していた)
  let sm = false; try { sm = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640); } catch (_) { sm = false; }
  const mul = o && o.ax && o.ax.mul ? o.ax.mul : aid === 'mua' ? 1.5 : 2.4;
  // 絵: 育成を始めたときの服(msxBody → msxWearDraw・#8682)の表情。みゅあ=はしゃぐ顔・きき=気合いの入った顔(怒り顔を「本気」に使う)
  const body = typeof msxBody === 'function' ? msxBody(aid, aid === 'kiki' ? 'angry' : 'excited') : '';
  const n = (c) => Array.from({ length: c }, (_, i) => i);
  if (arrOnly) return <MsxAxAtsuCut s={s} o={o} ctx={ctx} first={first} short={short} sm={sm} kdMs={kdMs} finish={finish}/>;
  if (aid === 'kiki') {
    const kStyle = first && !short ? { '--kd': '.9s' } : undefined;
    return (<div className={`msx-ax kiki${short ? ' short' : ''}${sm ? ' sm' : ''}${rn ? rn.cls : ''}`} onClick={finish} data-msx-ax-cut="kiki" style={kStyle}>
      <span className="bg"/>
      <div className="shk">
        <span className="aura" aria-hidden="true"/>
        {short ? null : n(sm ? 7 : 10).map((i) => <i key={i} className="emb" aria-hidden="true" style={{ left: `${4 + ((i * 23) % 52)}%`, '--ed': `${(i % 5) * 0.16}s`, '--ex': `${((i * 37) % 60) - 30}px` }}/>)}
        <span className="lines" aria-hidden="true"/><span className="burst" aria-hidden="true"/><span className="ring" aria-hidden="true"/>
        {body ? <div className="who"><img src={body} alt=""/></div> : null}
        {rn ? rn.layer : null}
        <span className="flash" aria-hidden="true"/>
        <div className="big">{rn ? '一撃入魂' : '🔥 一撃入魂'}</div>
      </div>
      <span className="dots" aria-hidden="true">……</span>
      <div className="bub">一撃だけ、でつ<small>上がる能力全ての伸び ×{mul}</small></div>
    </div>);
  }
  const st = msxAxStage(s);
  const cols = ['#f472b6', '#fde047', '#67e8f9', '#a78bfa', '#fb7185', '#34d399'];
  // ✨★♥ の舞い: みゅあの胸のあたり(右寄り)から外へ広がる。数は小さい画面で減らす
  const tw = ['✨', '★', '✦', '♥', '✨', '★'];
  const twN = sm ? 10 : 16;
  return (<div className={`msx-ax mua${short ? ' short' : ''}${sm ? ' sm' : ''}${rn ? rn.cls : ''}`} onClick={finish} data-msx-ax-cut="mua">
    <span className="bg"/>
    <span className="rays" aria-hidden="true"/>
    <div className="band"><b>{rn ? 'キラキラ声援!' : '✨ キラキラ声援!'}</b>{rn ? <span className="sweep" aria-hidden="true"/> : null}</div>
    {body ? <div className="who"><img src={body} alt=""/></div> : null}
    {rn ? rn.layer : null}
    {short || rn ? null : n(twN).map((i) => { const a = (i / twN) * Math.PI * 2; const r = 90 + (i % 3) * 40; return <i key={`t${i}`} className="tw" aria-hidden="true" style={{ left: '68%', top: '52%', fontSize: `${14 + (i % 4) * 5}px`, color: i % 6 === 3 ? '#fb7185' : undefined, '--tx': `${Math.round(Math.cos(a) * r)}px`, '--ty': `${Math.round(Math.sin(a) * r * 0.8)}px`, '--tl': `${0.3 + (i % 5) * 0.12}s`, '--td': `${0.8 + (i % 4) * 0.15}s` }}>{tw[i % tw.length]}</i>; })}
    {rn ? (st === 'ep3b' ? <span className="orb" aria-hidden="true"/> : null) : <span className={`prop${st === 'ep3b' ? ' glow' : ''}`} aria-hidden="true">{st === 'ep3b' ? '🧿' : '📣'}</span>}
    {short || st === 'ep3b' ? null : n(3).map((i) => <span key={`w${i}`} className="wave" aria-hidden="true" style={{ '--wd': `${0.4 + i * 0.22}s` }}/>)}
    <div className="bub">いっけぇー!<small>伸び ×{mul}・ストレスが増えない・失敗しにくい</small></div>
    {short ? null : n(sm ? 12 : 18).map((i) => <i key={i} className="cf" style={{ left: `${(i * 37) % 100}%`, background: cols[i % cols.length], animationDelay: `${(i % 7) * 0.08}s`, animationDuration: `${0.9 + (i % 5) * 0.15}s` }}/>)}
  </div>);
}

// あつ流アレンジの見せ場(演1・r1205-043)。MsxAxCutin の骨組み(長さ・とばす・軽め設定・音)のまま、あつの場面だけ描く
//   ① あつの方眼の地に線が走る ② 立ち絵の上半分(みゅあ・ききと同じ大きさ)+ 吹き出し(決め台詞+効き目だけ)
//   ③ 選んだ3つの能力の札が 1→2→3 の順に押される(割合つき) ④ 残りの★がひとつ消える。弟子 Lv3 以上なら弟子の顔と帯、技があれば技の札。約束の1枚は呼んだ仲間が飛び込む
function MsxAxAtsuCut({ s, o, ctx, first, short, sm, kdMs, finish }) {
  const SUC = msxSuc && msxSuc.SUC; const A = SUC && SUC.ARRANGE ? SUC.ARRANGE : { max: 3, shares: [1, 0.35, 0.15] };
  const st = o.arrange && Array.isArray(o.arrange.stats) ? o.arrange.stats : [];
  const call = o.arrange && Number.isInteger(o.arrange.call) && s.team[o.arrange.call] ? s.team[o.arrange.call] : null;
  const left = SUC && typeof SUC.arrLeft === 'function' ? SUC.arrLeft(s) : 0; // 使ったあとの残り
  const body = typeof msxBody === 'function' ? msxBody('atsu', 'happy') : '';
  const kime = msxAxLine(ctx, 'atsu', call ? 'cutCall' : first ? 'cutFirst' : 'cut');
  const nm = (k) => (typeof MSX_STAT_NAME !== 'undefined' ? MSX_STAT_NAME[k] : k);
  const ic = (k) => (typeof MSX_STAT_ICON !== 'undefined' ? MSX_STAT_ICON[k] : '');
  const step = kdMs / 1000; const cd = (j) => `${(step * (1 + j * 0.4)).toFixed(2)}s`; // 札を押す時(音の kd・kd2・kd3 と同じ)
  const d = SUC && typeof SUC.dscOf === 'function' ? SUC.dscOf(s) : null;
  const side = []; // 弟子の顔と帯(Lv3 以上)・技の札
  if (d && typeof msxDscBelt === 'function') {
    [[1, d.i, d.lv, d.tk], ...(d.d2 ? [[2, d.d2.i, d.d2.lv, d.d2.tk]] : [])].forEach(([w, i, lv, tk]) => {
      if (lv < 3 || !s.team[i]) return; const b = msxDscBelt(w, lv);
      side.push(<span key={`d${w}`} data-msx-ax-dsc={w}><img src={msxMonImg(s.team[i].species)} alt=""/><i style={{ '--bc': b.c }} aria-hidden="true"/>{b.star ? '★' : ''}{b.title}</span>);
      const key = Array.isArray(s.team[i].top) ? s.team[i].top[0] : null;
      if (tk > 0 && typeof MSX_DSC_TECH !== 'undefined' && MSX_DSC_TECH[key]) side.push(<span key={`t${w}`} data-msx-ax-tech={key}>🥋 {MSX_DSC_TECH[key].n}</span>);
    });
  }
  return (<div className={`msx-ax atsu${short ? ' short' : ''}${sm ? ' sm' : ''}`} onClick={finish} data-msx-ax-cut="atsu" data-msx-arr-cut style={{ '--cd3': cd(2) }}>
    <span className="bg"/><span className="run" aria-hidden="true"/>
    <div className="band"><b>🔀 あつ流アレンジ!</b></div>
    {body ? <div className="who"><img src={body} alt=""/></div> : null}
    <div className="bub">{kime}<small>上がる能力を組み替え</small></div>
    <div className="pips" aria-label={`残り${left}回`}>{Array.from({ length: A.max }, (_, j) => <span key={j} className={j < left ? '' : j === left ? 'gone' : 'off'}>★</span>)}</div>
    {side.length ? <div className="side">{side}</div> : null}
    {call ? <div className="call" data-msx-ax-call><img src={msxMonImg(call.species)} alt=""/></div> : null}
    <div className="cards">{st.map((k, j) => <div key={k} className="cd" style={{ '--cd': cd(j) }} data-msx-ax-card={k}><i>{j + 1}</i><span className="ic" aria-hidden="true">{ic(k)}</span><b>{nm(k)}</b><small>×{A.shares[j]}</small></div>)}</div>
  </div>);
}

// カットインのあと、結果の場面で助手の吹き出しに出す一言(その場の一言+初回の一言)。{ t, e } か null(r1205-037)
const msxAxAfterSay = (ctx, s, o) => {
  // あつ流アレンジ: 札の人数で変わる その場の一言(56-monsuc-atsuarr.jsx の台本)
  if (s && s.aid === 'atsu' && o && o.arrange && !o.ax && typeof msxArrLine === 'function' && typeof msxArrCutId === 'function') {
    const l = msxArrLine(ctx, msxArrCutId((o.card && Array.isArray(o.card.members) ? o.card.members.length : 0), Number.isInteger(o.arrange.call)));
    return l && l.t ? { t: l.t, e: 'happy' } : null;
  }
  if (!msxAxOn(s) || !o || !o.ax) return null;
  const aid = s.aid;
  const st = msxAxStage(s);
  const first = !!o.ax.first;
  let main = '';
  if (aid === 'kiki') main = msxAxLine(ctx, aid, 'cut');
  else main = msxAxLine(ctx, aid, st === 'ep3a' ? 'cut3a' : st === 'ep3b' ? 'cut3b' : (s.ax3 && Number.isFinite(Number(s.ax3.n)) ? Number(s.ax3.n) : 1) % 2 === 0 ? 'voice' : 'cut');
  const fl = first ? msxAxLine(ctx, aid, 'first') : '';
  const t = [main, fl].filter(Boolean).join(' ');
  return t ? { t, e: aid === 'kiki' ? 'angry' : 'excited' } : null;
};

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
//   切り札は枠のボタンでなく、下の列の判子の札 MsxAxToggle(入れてから橙の板で決める・r1205-044)。線の数は芯の ax3Can の値を読む
//   この部品は 56-monsuc-aidlook.jsx より後ろに並んでいる(parts.json)ので、ここで書き足せる
if (typeof MSX_AIDX_UI !== 'undefined' && MSX_AIDX_UI && typeof MSX_AIDX_UI === 'object') {
  MSX_AIDX_UI.mua = {
    gauge: (s) => {
      if (!msxAxOn(s) || s.aid !== 'mua') return null;
      msxAxPreload();
      const can = msxAxCan(s); const need = can && can.need ? can.need : 5; const e = Math.round(Number(s.ax3.e) || 0);
      let small = false; try { small = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 640); } catch (_) { small = false; } // 小さい画面は帯の中に入るので、★5つだと右で切れる → 棒にする
      return { kind: small ? 'bar' : 'pips', n: Math.min(e, need), max: need, label: 'エール', ready: e >= need, note: e >= need ? (e > need ? `いけるよ!(${e})` : 'いけるよ!') : Number(s.stress) >= 60 ? 'いまはたまらない' : `あと${need - e}` };
    },
  };
  MSX_AIDX_UI.kiki = {
    gauge: (s) => {
      if (!msxAxOn(s) || s.aid !== 'kiki') return null;
      msxAxPreload();
      const can = msxAxCan(s); const line = can && Number.isFinite(can.line) ? can.line : 90; const hp = Math.round(Number(s.hp) || 0); const mx = Math.max(1, Math.round(Number(s.hpMax) || 100));
      return { kind: 'bar', n: hp, max: mx, label: '入魂', line: Math.min(1, line / mx), ready: hp >= line, note: hp >= line ? 'いけまつ' : `あと${line - hp}` };
    },
  };
}
