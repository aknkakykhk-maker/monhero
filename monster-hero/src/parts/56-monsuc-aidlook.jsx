// ===== モンヒロサクセス 助手ごとの育成画面の見た目(案B「額縁ごと替える」・台帳 r1204-008 追記7・r1204-022 追記1) =====
// 資料: docs/progress/monsuc-aid-look-2026-12-04/README.md(案の比べ方・「作ったもの」の節につなぎ方)
// デバッグの試し(β3 の印の中・既定は切): デバッグの入口から開いたときだけ、切替 mh_monsuc_dbg_aidlook_v1 が '1' なら
//   育成ホームとトレーニングの画面を、助手(みゅあ・あつ・きき)ごとの地の模様・外枠・場面の色・名札・ボタンの色にする。
//   見た目だけ。育成の記録・子・ランキングには何も書かない(保存は切替の印のキー1つだけ)。更新履歴・ヘルプには載せない(デバッグ専用)
//
// ■ 独自の仕組みの枠(ほかの会話が中身を入れる)
//   この部品は「置き場所」だけを作る。中身は助手の仕組みを作る会話が MSX_AIDX_UI[助手id] に登録する:
//     MSX_AIDX_UI.mua = {
//       gauge(s, v) → null か { kind: 'pips' | 'tickets' | 'bar', n: 今の数, max: 最大, label?: '名前(6字まで)', line?: 0〜1(bar の白い線), ready?: 切り札が使える(true=しるしが灯る・false=しるしが灰色), note?: '右の短い字(12字まで)', mini?: '低い画面で数が0のとき★の代わりに出す字(6字まで)', miniOnly?: true なら上の帯の下の帯は出さず、低い画面の印だけ(自分の帯を持つ助手) },
//       button(s, v, ctx) → null か { label: '✨ 声援', on?: 入っているか, disabled?: 押せないか, onPress(), name?: '札の名前', sub?: '札の2行目', mark?: '判子の字(2字)' },
//         name があると判子の札(StampToggle)で出す(r1205-044)。無いと今までの丸いボタン
//     };
//   ctx = { run, setRun, stat, card, doAct }(トレーニングの画面の中のもの)。登録が無い助手は帯もボタンも出さない(名札・色だけ)。
//   gauge はホーム・トレーニングの上の帯のすぐ下(低い画面は帯の中に小さく)、button はトレーニングの下の列で主なボタンの左に出る。
//   登録はこのファイルより後ろの部品のどこで書いてもよい(画面を描くときに読む)

const MSX_DBG_AIDLOOK_KEY = 'mh_monsuc_dbg_aidlook_v1';
const msxDbgAidLookRead = () => { try { return localStorage.getItem(MSX_DBG_AIDLOOK_KEY) === '1'; } catch (_) { return false; } };
const msxDbgAidLookWrite = (on) => { try { if (on) localStorage.setItem(MSX_DBG_AIDLOOK_KEY, '1'); else localStorage.removeItem(MSX_DBG_AIDLOOK_KEY); } catch (_) {} };

// 中身の登録先(上の説明)
const MSX_AIDX_UI = {};

// 助手ごとの色と形。主の色 → ボタンの終わりの色は、どちらも白い字が読める濃さ
const MSX_AIDLOOK = Object.freeze({
  mua: Object.freeze({ name: 'みゅあ', icon: '✨', main: '#ff4fa3', sub: '#ff9a3c', deep: '#3d1036', glow: 'rgba(255,79,163,.6)',
    bg: 'radial-gradient(circle at 12% 18%,rgba(255,226,90,.55) 0 2px,transparent 3px),radial-gradient(circle at 70% 8%,rgba(255,255,255,.5) 0 1.5px,transparent 2.5px),radial-gradient(circle at 40% 60%,rgba(255,120,190,.45) 0 2px,transparent 3px),radial-gradient(circle at 88% 70%,rgba(255,226,90,.5) 0 2px,transparent 3px)', size: '90px 90px',
    tint: 'radial-gradient(ellipse at 50% 0%,rgba(255,120,190,.30),transparent 60%)' }),
  atsu: Object.freeze({ name: 'あつ', icon: '🔀', main: '#f07b12', sub: '#1f86d1', deep: '#2a1a0a', glow: 'rgba(240,123,18,.55)',
    bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 24px),repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,transparent 1px 24px)', size: 'auto',
    tint: 'linear-gradient(180deg,rgba(240,123,18,.18),transparent 45%)' }),
  kiki: Object.freeze({ name: 'きき', icon: '🔥', main: '#e0332b', sub: '#7a0f12', deep: '#141018', glow: 'rgba(224,51,43,.6)',
    bg: 'repeating-linear-gradient(135deg,rgba(255,255,255,.045) 0 2px,transparent 2px 12px)', size: 'auto',
    tint: 'radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(0,0,0,.45) 100%)' }),
  // β4 の新しい助手。場所の模様: ソラシド = 予定表のます目 / きゅうこ = 先を読む線 / えるびん = やわらかい灯り
  sorashido: Object.freeze({ name: 'ソラシド', icon: '📅', main: '#0f8f84', sub: '#1d6fa5', deep: '#0a2a2e', glow: 'rgba(15,143,132,.55)',
    bg: 'linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,transparent 1px)', size: '56px 40px,56px 40px',
    tint: 'linear-gradient(180deg,rgba(45,212,191,.16),transparent 45%)' }),
  kyuko: Object.freeze({ name: 'きゅうこ', icon: '👁️', main: '#d63384', sub: '#7c3aed', deep: '#2a1030', glow: 'rgba(214,51,132,.55)',
    bg: 'repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 1px,transparent 1px 28px)', size: 'auto',
    tint: 'radial-gradient(ellipse at 50% 0%,rgba(214,51,132,.20),transparent 60%)' }),
  erubin: Object.freeze({ name: 'えるびん', icon: '🤲', main: '#a16b1f', sub: '#7a4a1a', deep: '#2b1e10', glow: 'rgba(214,180,122,.5)',
    bg: 'radial-gradient(circle at 50% 50%,rgba(255,226,170,.14) 0 6px,transparent 14px)', size: '110px 110px',
    tint: 'radial-gradient(ellipse at 50% 100%,rgba(255,214,140,.22),transparent 65%)' }),
});

// いまの画面で見た目を替える助手(無ければ null)。debug … デバッグの入口から開いたときだけ true
//   β3 の公開(r1204-044)のあとは、β3 で始めた育成(msxRunIsB3)なら誰でも。公開の前に始めた途中の育成は今までどおり(替えない)
const msxAidLookAid = (run, debug) => {
  const relOn = typeof msxBeta3Rel === 'function' && msxBeta3Rel() && typeof msxRunIsB3 === 'function' && msxRunIsB3(run);
  if (!relOn && (debug !== true || !msxDbgAidLookRead())) return null;
  const aid = run && run.s && typeof run.s.aid === 'string' ? run.s.aid : null;
  return aid && Object.prototype.hasOwnProperty.call(MSX_AIDLOOK, aid) ? aid : null;
};
// MonheroSuccessScreen が描くたびに入れる(上の帯の中の小さいゲージが読む)
let msxAidLookCur = null;

const msxAidLookCss = (aid) => {
  const t = MSX_AIDLOOK[aid];
  if (!t) return '';
  return `
.msx.lk{--lk:${t.main};--lkd:${t.deep}}
.msx.lk{background:${t.bg},linear-gradient(180deg,${t.deep},#0f0c1d)!important;background-size:${t.size},auto!important;box-shadow:inset 0 0 0 3px ${t.main}}
.msx.lk .v-band{border-color:${t.main}!important;box-shadow:0 0 0 1px ${t.main}66,0 0 14px ${t.glow}!important}
.msx.lk .v-p.main,.msx.lk .v-ft button.go:not(.mhg-plate){background:linear-gradient(135deg,${t.main},${t.sub})!important;box-shadow:0 0 12px ${t.glow}!important}
.msx.lk .v-tr.sel .o{box-shadow:0 0 0 3px ${t.main},0 0 14px ${t.glow}!important}
.msx.lk .v-scene.lk-sc{position:relative}
.msx.lk .v-scene.lk-sc::after{content:'';position:absolute;inset:0;background:${t.tint};pointer-events:none;z-index:2;border-radius:inherit}
.msx.lk .lk-name{position:absolute;left:8px;top:6px;z-index:5;display:flex;align-items:center;gap:4px;padding:2px 10px 2px 2px;border-radius:999px;background:${t.main};color:#fff;font-size:11px;font-weight:900;pointer-events:none;white-space:nowrap}
.msx.lk .lk-name img{width:22px;height:22px;border-radius:50%;background:#fff;object-fit:cover;object-position:50% 15%}
.msx.lk .v-scene[data-msx-train-swipe] .v-chips{top:36px!important}
.msx.lk .lk-strip{display:flex;align-items:center;gap:6px;margin:6px 0 0;padding:0 10px;min-height:32px;border-radius:10px;font-size:12px;font-weight:800;color:#fff;box-sizing:border-box;flex:0 0 auto;background:linear-gradient(90deg,${t.main}40,${t.main}b0);border:1.5px solid ${t.main};box-shadow:0 0 12px ${t.glow}}
.msx.lk .lk-strip .lk-ic{font-size:16px}.msx.lk .lk-strip .lk-lb{white-space:nowrap}.msx.lk .lk-strip .lk-n{margin-left:auto;font-size:11px;white-space:nowrap}
.msx.lk .lk-pips{display:flex;gap:2px}.msx.lk .lk-pips i{font-style:normal;font-size:14px;opacity:.28}.msx.lk .lk-pips i.on{opacity:1;color:#ffe25a;text-shadow:0 0 6px ${t.glow}}
.msx.lk .lk-pips i.tk{filter:grayscale(1)}.msx.lk .lk-pips i.tk.on{filter:none}
.msx.lk .lk-bar{position:relative;flex:1 1 auto;min-width:50px;height:11px;border-radius:2px;background:#000b;overflow:hidden;transform:skewX(-20deg);box-shadow:0 0 0 1px #fff4}
.msx.lk .lk-bar b{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#ff9a3c,${t.main})}
.msx.lk .lk-bar em{position:absolute;top:-2px;bottom:-2px;width:2px;background:#fff}
.msx.lk .lk-mini{display:none;order:9;margin-left:auto;align-items:center;gap:3px;padding:1px 8px;border-radius:999px;border:1.5px solid ${t.main};background:${t.main}33;font-size:12px;white-space:nowrap}
.msx.lk .lk-mini .lk-pips i{font-size:11px}.msx.lk .lk-mini .lk-mn{font-size:11px;font-weight:900;color:#cbd5e1}.msx.lk .lk-mini .lk-bar{width:46px;min-width:46px;flex:0 0 auto;height:8px}
.msx.lk .v-ft .lk-sp{flex:0 0 auto;display:flex;align-items:center;justify-content:center;text-align:center;min-height:48px;min-width:84px;padding:0 10px;border-radius:14px;font-weight:900;font-size:12px;color:#fff;border:2px solid #fff8;background:linear-gradient(135deg,${t.main},${t.sub});box-shadow:0 0 10px ${t.glow};white-space:nowrap}
.msx.lk .v-ft .lk-sp.on{border-color:#fde047;box-shadow:0 0 0 2px #fde047,0 0 12px ${t.glow}}
.msx.lk .v-ft .lk-sp:disabled{opacity:.45;box-shadow:none}
.msx.lk .lk-strip.wait .lk-ic,.msx.lk .lk-mini.wait .lk-ic{filter:grayscale(1);opacity:.45}
.msx.lk .lk-strip.ready .lk-ic,.msx.lk .lk-mini.ready .lk-ic{filter:drop-shadow(0 0 4px #ffd23f) drop-shadow(0 0 8px ${t.main});animation:lkLit 1.4s ease-in-out infinite}
.msx.lk .lk-strip.ready .lk-n{color:#ffe25a;text-shadow:0 0 6px ${t.glow}}
@keyframes lkLit{0%,100%{transform:scale(1)}50%{transform:scale(1.18)}}
@media (prefers-reduced-motion:reduce){.msx.lk .lk-ic{animation:none!important}}
@media (max-height:700px){.msx.lk .lk-strip,.msx.lk .lk-name{display:none}.msx.lk .lk-mini{display:inline-flex}}
`;
};

// ゲージの中身(登録の gauge が返した形を描く)
const msxAidGaugeOf = (aid, s, v) => {
  const ui = MSX_AIDX_UI[aid];
  if (!ui || typeof ui.gauge !== 'function') return null;
  let g = null;
  try { g = ui.gauge(s, v); } catch (_) { g = null; }
  if (!g || typeof g !== 'object') return null;
  const kind = g.kind === 'tickets' || g.kind === 'bar' ? g.kind : 'pips';
  const max = Math.max(1, Math.min(kind === 'bar' ? 99999 : 10, Math.round(Number(g.max) || 0))); // ★・券は並べる数なので10まで。棒は割合だけ(体力の最大など)
  const n = Math.max(0, Math.min(max, Number(g.n) || 0));
  const line = Number.isFinite(Number(g.line)) ? Math.max(0, Math.min(1, Number(g.line))) : null;
  const ready = g.ready === true ? true : g.ready === false ? false : null;
  return { kind, n, max, line, ready, label: typeof g.label === 'string' ? g.label.slice(0, 6) : '', note: typeof g.note === 'string' ? g.note.slice(0, 12) : '', mini: typeof g.mini === 'string' ? g.mini.slice(0, 6) : '', miniOnly: g.miniOnly === true };
};
const MsxAidGaugeBody = ({ g }) => {
  if (g.kind === 'bar') {
    return <span className="lk-bar"><b style={{ width: `${Math.round((g.n / g.max) * 100)}%` }}/>{g.line != null ? <em style={{ left: `${Math.round(g.line * 100)}%` }}/> : null}</span>;
  }
  const tk = g.kind === 'tickets';
  return <span className="lk-pips">{Array.from({ length: g.max }, (_, i) => <i key={i} className={`${tk ? 'tk' : ''}${i < g.n ? ' on' : ''}`}>{tk ? '🎫' : '★'}</i>)}</span>;
};

// 置き場所: 上の帯のすぐ下の帯(ホーム・トレーニング)
function MsxAidStrip({ s, v }) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const t = MSX_AIDLOOK[aid]; const g = msxAidGaugeOf(aid, s, v);
  const info = typeof msxAidInfoOn === 'function' && msxAidInfoOn(s); // β4: 帯を押すと説明の窓(56-monsuc-aidinfo.jsx)
  return (
    <>
      <style>{msxAidLookCss(aid)}</style>
      {g && !g.miniOnly ? (() => {
        const p = { className: `lk-strip${g.ready === true ? ' ready' : g.ready === false ? ' wait' : ''}${info ? ' msx-info' : ''}`, 'data-msx-aidx-gauge': aid, 'data-msx-aidx-ready': g.ready == null ? undefined : String(g.ready) };
        const inn = <><span className="lk-ic" data-ki={msxKiOf(t.icon)}>{msxKiOf(t.icon) ? null : cardIconNode(t.icon, 16)}</span>{g.label ? <span className="lk-lb">{g.label}</span> : null}<MsxAidGaugeBody g={g}/>{aid === 'atsu' && typeof MsxDscMini === 'function' ? <MsxDscMini s={s}/> : null}{g.note ? <span className="lk-n">{g.note}</span> : null}</>;
        return info ? <TapCard {...p} markColor={t.main} onClick={msxAidInfoOpen}>{inn}</TapCard> : <div {...p}>{inn}</div>;
      })() : null}
      {s.rankBeta === 4 && typeof MsxAidInfoHost === 'function' ? <MsxAidInfoHost s={s}/> : null}
    </>
  );
}
// 置き場所: 上の帯の中(低い画面だけ CSS で見せる)
function MsxAidMini({ s }) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const g = msxAidGaugeOf(aid, s, null);
  if (!g) return null;
  const t = MSX_AIDLOOK[aid];
  const press = s.rankBeta === 4 ? (typeof msxA2On === 'function' && msxA2On(s) ? () => { if (msxA2OpenCur) msxA2OpenCur(); } : typeof msxAidInfoOn === 'function' && msxAidInfoOn(s) ? msxAidInfoOpen : null) : null; // β4: 印からも窓を開ける
  const Mini = press ? 'button' : 'span';
  return <Mini {...(press ? { type: 'button', onClick: press, 'aria-label': `${t.name}の力` } : {})} className={`lk-mini${g.ready === true ? ' ready' : g.ready === false ? ' wait' : ''}`} data-msx-aidx-mini={aid}><span className="lk-ic" data-ki={msxKiOf(t.icon)}>{msxKiOf(t.icon) ? null : t.icon}</span>{g.mini && g.n <= 0 ? <span className="lk-mn">{g.mini}</span> : <MsxAidGaugeBody g={g}/>}</Mini>;
}
// 場面の左上の名札「(顔)✨ みゅあの特訓」
function MsxAidName({ s }) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const t = MSX_AIDLOOK[aid];
  const face = typeof msxFace === 'function' ? msxFace(aid, 'normal') : null; // 吹き出しと同じ出し口(着替えの服を固定しているときはその服の顔)
  return <div className="lk-name" data-msx-aidx-name={aid} data-ki={msxKiOf(t.icon)}>{face ? <img src={face} alt=""/> : null}{msxKiOf(t.icon) ? <span>{t.name}の特訓</span> : <>{cardIconNode(t.icon, 16)} {t.name}の特訓</>}</div>;
}
// 置き場所: トレーニングの下の列・主なボタンの左(切り札)
function MsxAidSpBtn({ s, v, ctx }) {
  const aid = msxAidLookCur;
  if (!aid || !s || s.aid !== aid) return null;
  const ui = MSX_AIDX_UI[aid];
  if (!ui || typeof ui.button !== 'function') return null;
  let b = null;
  try { b = ui.button(s, v, ctx || {}); } catch (_) { b = null; }
  if (!b || typeof b !== 'object' || typeof b.label !== 'string') return null;
  const press = () => { if (typeof b.onPress === 'function') b.onPress(); };
  // 判子の札(41-game-buttons.jsx の StampToggle・台帳 r1205-044)。name・sub・mark を返す登録だけ。無ければ今までの丸いボタン
  if (typeof StampToggle === 'function' && typeof b.name === 'string' && b.name) {
    const face = typeof msxFace === 'function' ? msxFace(aid, 'normal') : null;
    return <StampToggle on={!!b.on} onChange={press} disabled={!!b.disabled} label={b.name} sub={typeof b.sub === 'string' ? b.sub : ''} mark={typeof b.mark === 'string' && b.mark ? b.mark : '済'}
      icon={face && typeof GameIcon === 'function' ? <GameIcon src={face} size={28} round/> : null} data-msx-aidx-btn={aid}/>;
  }
  return <button type="button" className={`lk-sp${b.on ? ' on' : ''}`} disabled={!!b.disabled} data-msx-aidx-btn={aid} onClick={press}>{b.label}</button>;
}

// デバッグ欄の切替
function MsxDbgAidLookToggle() {
  const [on, setOn] = useState(msxDbgAidLookRead);
  return (
    <button type="button" className="msx-btn sub" data-msx-dbg-aidlook={on ? 'on' : 'off'} onClick={() => { msxDbgAidLookWrite(!on); setOn(!on); }}>
      {on ? '✅' : '⬜'} 助手ごとの育成画面の見た目(β3の試し・案B・見た目だけ・すぐ効く)
    </button>
  );
}
