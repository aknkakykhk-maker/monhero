// ===== モンサク β4 の いまの助手3人(みゅあ・あつ・きき)の見せ方の改良(2026-12-22 社長「見た目も強さも」・docs/progress/monsuc-new-aids-2026-12-22/OLD-AIDS.md) =====
// β4 で始めた育成(rankBeta 4)だけに出る。前の版の途中の育成は今までどおり。何も保存しない。公開の印は monsucBeta4(育成の版で決まる)。
//   MsxAidInfo … 帯(56-monsuc-aidlook.jsx の MsxAidStrip)や小さい画面の印を押すと開く説明の窓(みゅあ・きき)。数は芯の ax3For から読む
//   MsxDscMini … あつの帯に出す弟子の顔とLv
//   MSX_AID_KIT_CSS … あつ流アレンジの窓・効いたときのカットイン・結果の札を、素材の板(56-monsuc-kit.jsx の --k-*)にそろえる
const msxAidInfoOn = (s) => !!s && s.rankBeta === 4 && typeof msxAxOn === 'function' && msxAxOn(s) && ['mua', 'kiki'].includes(s.aid);
let msxAidInfoOpenCur = null;
const msxAidInfoOpen = () => { if (msxAidInfoOpenCur) msxAidInfoOpenCur(); };
function MsxAidInfo({ s, onClose }) {
  const SUC = msxSuc.SUC; const T = SUC.ax3For(s.aid, s.rankBeta === 4); const can = SUC.ax3Can(s); const c = (ep) => SUC.ax3Pick(s, ep);
  const rows = s.aid === 'mua'
    ? [['遊ぶ', `エール+${T.earn.play + (c(1) === 'b' ? T.play1b : 0)}`], ['休む', `エール+${T.earn.rest + (c(2) === 'a' ? T.rest2a : 0)}`], ['褒める', `エール+${T.earn.praise}`]]
    : [['いまの体力', String(Math.round(s.hp))], ['使える体力', `${can.line}から`]];
  const lines = s.aid === 'mua'
    ? [`エールが${can.need}たまると、声援を1回使える`, `声援のトレーニングは、伸びが${T.gain}倍${c(1) === 'a' ? `(ライフ・回避は${T.gain1a}倍)` : ''}でストレスが増えない`, `ストレスが${T.stressStop}以上のあいだは、エールがたまらない`]
    : [`上がる能力が全部${c(1) === 'a' ? T.gain1a : T.gain}倍伸びる`, `使うと、体力がふだんより${c(1) === 'b' ? T.hpAdd1b : T.hpAdd}多く減る`, '休むと、体力は最大の5割〜9割回復する'];
  const say = s.aid === 'mua' ? 'エールがたまったら、声援できるよ！ 遊ぶといちばんたまるんだ！' : '体力がたくさんある時の一撃が、いちばん強いでつ。使ったら、休みましょう';
  return (
    <MsxA2Sheet s={s} title={MSX_AX_NAME[s.aid].name} onClose={onClose}>
      <MsxSay aid={s.aid} ex="happy" text={say}/>
      <div className="g" style={{ gridTemplateColumns: `repeat(${rows.length},minmax(0,1fr))` }} data-msx-aidinfo-rows>{rows.map(([k, v]) => <div key={k} className="c"><span className="n">{k}</span><b style={{ fontSize: 13 }}>{v}</b></div>)}</div>
      {lines.map((t) => <p className="nar" key={t}>{t}</p>)}
    </MsxA2Sheet>
  );
}
// 帯の外側に1つ置く窓の口(帯が隠れる低い画面でも、上の帯の印から開ける)
function MsxAidInfoHost({ s }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { const f = () => setOpen(true); msxAidInfoOpenCur = f; return () => { if (msxAidInfoOpenCur === f) msxAidInfoOpenCur = null; }; }, []);
  msxAidKitCss();
  if (typeof msxA2EnsureCss === 'function') msxA2EnsureCss();
  return open && msxAidInfoOn(s) ? <MsxAidInfo s={s} onClose={() => setOpen(false)}/> : null;
}
// あつの弟子(一番弟子 → いれば二番弟子)
function MsxDscMini({ s }) {
  const SUC = msxSuc && msxSuc.SUC; const d = s && s.rankBeta === 4 && SUC && typeof SUC.dscOf === 'function' ? SUC.dscOf(s) : null;
  if (!d) return null;
  const one = (x, k) => (s.team[x.i] ? <span key={k} className="msx-dscm" data-msx-dsc-mini={k}><MsxMonFace species={s.team[x.i].species} colors={s.team[x.i].colors} alt={msxMemberName(s.team[x.i])}/>Lv.{x.lv}</span> : null);
  return <span className="msx-dscms"><small>弟子</small>{one({ i: d.i, lv: d.lv }, 1)}{d.d2 ? one({ i: d.d2.i, lv: d.d2.lv }, 2) : null}</span>;
}

const MSX_AID_KIT_CSS = `
.msx.lk .lk-strip.msx-info{width:100%;min-height:44px;text-align:left;margin-bottom:0}
.msx button.mhg-tap.msx-info::after{left:auto;top:auto;right:0;bottom:0;width:18px;height:18px;min-width:0;min-height:0;transform:none}
.msx .msx-dscms{display:inline-flex;align-items:center;gap:4px;margin-left:auto;font-size:11px;font-weight:900;white-space:nowrap}.msx .msx-dscms+.lk-n{margin-left:8px!important}
.msx .msx-dscm{display:inline-flex;align-items:center;gap:2px}.msx .msx-dscm img{width:28px;height:28px;object-fit:contain}
.msx.kit .msx-arr-sheet{position:absolute;justify-content:center;padding:14px;background:#0b0920cc;z-index:40}
.msx.kit .msx-arr-sheet .pn{background:linear-gradient(180deg,#1a0f0866,#1a0f08a6),var(--k-desk) 50% 50%/cover;border:13px solid;border-image:var(--k-frame) 62/21px stretch;border-radius:14px;color:#fff3d8;padding:12px;max-height:100%}
.msx.kit .msx-arr-sheet .hd{color:#ffe6ac;font-size:16px}
.msx.kit .msx-arr-sheet .now>span{background:#0006}.msx.kit .msx-arr-sheet .now span span{background:none;padding:0}
.msx.kit .msx-arr-sheet .st{gap:8px 6px;margin-top:10px}
.msx.kit .msx-arr-sheet .st button{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;color:var(--kc-board);min-height:56px;padding:6px 4px;text-align:center}
.msx.kit .msx-arr-sheet .st button.sel{border-image-source:var(--k-boardtag);color:#6b1504}
.msx.kit .msx-arr-sheet .st button.cap{border-image-source:var(--k-boardoff);color:#f1efe8;opacity:1}
.msx.kit .msx-arr-sheet .st small{color:#166534}.msx.kit .msx-arr-sheet .st button.cap small{color:#f1efe8}
.msx.kit .msx-arr-sheet .st i.no{left:auto;right:-3px;top:-9px;width:22px;height:22px;line-height:22px;text-align:center;background:#b91c1c;color:#fff;font-weight:900}
.msx.kit .msx-arr-sheet .st .msx-a2-ki,.msx.kit .msx-arr-sheet .now .msx-a2-ki{white-space:nowrap}.msx.kit .msx-arr-sheet .msx-a2-ki .e{display:none}
.msx.kit .msx-arr-sheet .cl{background:#0005;border:1px solid #c9963f80}
.msx.kit .msx-arr-sheet .cl button{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;color:var(--kc-board);min-height:44px;padding:4px 10px;text-align:center}
.msx.kit .msx-arr-sheet .cl button.sel{border-image-source:var(--k-boardtag);color:#6b1504}
.msx.kit .msx-arr-sheet .arr-ft button{background:none;border:13px solid;border-image:var(--k-foot) 40 fill/12px stretch;border-radius:0;padding:0;color:var(--kc-foot);min-height:50px;text-align:center;filter:none}
.msx.kit .msx-arr-sheet .arr-ft .ok{border-image:var(--k-go) 48 fill/17px stretch;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill}
.msx.kit .msx-arr-sheet .arr-ft .ok[disabled]{border-image:var(--k-boardoff) 40 fill/13px stretch;-webkit-text-stroke:0;color:#f1efe8;opacity:1}
.msx.kit .msx-ax{border:13px solid;border-image:var(--k-frame) 62/21px stretch;inset:-13px}
.msx.kit .msx-ax .bub{background:none;border:14px solid;border-image:var(--k-talk) 34 fill/14px stretch;border-radius:0;box-shadow:none!important;padding:0 4px;filter:drop-shadow(0 3px 3px #0007)}
.msx.kit .msx-ax .band{background:none;border:14px solid;border-image:var(--k-strip) 45 fill/18px stretch;box-shadow:none;opacity:1}
.msx.kit .msx-ax.atsu .band{border-image:var(--k-foot) 40 fill/16px stretch}
.msx.kit .msx-ax.atsu .cd{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;box-shadow:none;color:var(--kc-board)}
.msx.kit .msx-axres{left:2cqw;right:auto;top:5cqh;bottom:auto;background:none;border:1px solid;border-image:var(--k-boardtag) 40 fill/10px stretch;border-radius:0;box-shadow:none;color:#6b1504;padding:4px 9px;font-size:min(12px,3.2cqw)}
`;
let msxAidKitCssDone = false;
const msxAidKitCss = () => {
  if (msxAidKitCssDone || typeof document === 'undefined') return;
  msxAidKitCssDone = true;
  const el = document.createElement('style'); el.setAttribute('data-msx-aidkit-css', '1'); el.textContent = MSX_AID_KIT_CSS; document.head.appendChild(el);
};
