// 広場と各入口の共通5タブ。画面移動の可否と既存処理はAppに委ねる。
// この部品では遷移先を保管せず、周回、所持、セーブに触れない。
// ★公開の印 HOME_REFRESH_PUBLIC_RELEASE は 17-release-changelog-login-missions.jsx にある(ヘルプと更新履歴の一覧を作る時に、もう読めるように)。真にすると、新しいホームと各入口が全員に出る。偽のあいだは今までの画面のまま(大型アップデートで一度に出す・社長 2026-12-22)。
//   公開前に見るときは、デバッグ設定の「新しいホームを見る」(この端末だけの印)。途中で画面が混ざらないよう、読み込みのときに1回だけ読む
const HOME_REFRESH_PREVIEW_KEY = 'mh_home_refresh_preview_proto';
const homeRefreshPreviewSaved = () => { try { return typeof localStorage !== 'undefined' && localStorage.getItem(HOME_REFRESH_PREVIEW_KEY) === '1'; } catch (_) { return false; } };
const HOME_REFRESH_PREVIEW_AT_LOAD = homeRefreshPreviewSaved();
const homeRefreshOn = () => HOME_REFRESH_PUBLIC_RELEASE || HOME_REFRESH_PREVIEW_AT_LOAD;
function HomeRefreshPreviewSwitch() {
  const [on, setOn] = useState(() => homeRefreshPreviewSaved());
  const set = (v) => { try { if (v) localStorage.setItem(HOME_REFRESH_PREVIEW_KEY, '1'); else localStorage.removeItem(HOME_REFRESH_PREVIEW_KEY); } catch (_) { /* 入れられなくても止めない */ } setOn(v); };
  const cls = (sel) => `min-h-[44px] rounded-xl text-[13px] font-black ${sel ? 'bg-emerald-700 text-white ring-2 ring-emerald-200' : 'bg-slate-800 text-slate-300'}`;
  return <section data-debug-home-refresh className="mb-3 rounded-2xl border border-emerald-400/50 bg-emerald-950/25 p-3">
    <h3 className="text-[13px] font-black text-emerald-100">新しいホームを見る(公開の前・この端末だけ)</h3>
    <p className="mt-1 text-[11px] font-bold text-emerald-200/90">切り替えたあと、ゲームを開き直すと替わります。いまは「{homeRefreshOn() ? '新しいホーム' : '今までのホーム'}」です。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">
      <button type="button" data-home-refresh-preview-pick="off" aria-pressed={!on} onClick={() => set(false)} className={cls(!on)}>今まで</button>
      <button type="button" data-home-refresh-preview-pick="on" aria-pressed={on} onClick={() => set(true)} className={cls(on)}>新しい</button>
    </div></section>;
}
const HOME_REFRESH_NAV_ITEMS = Object.freeze([
  { id: 'manage', label: 'M/B管理', icon: 'images/home-refresh/home/nav-mb.webp' },
  { id: 'market', label: 'マーケット', icon: 'images/home-refresh/home/nav-market.webp' },
  { id: 'home', label: 'ホーム', icon: 'images/home-refresh/home/nav-home.webp' },
  { id: 'temple', label: '神殿', icon: 'images/home-refresh/home/nav-temple.webp' },
  { id: 'life', label: '助手ライフ', icon: 'images/home-refresh/home/nav-assistant.webp' },
]);
const HOME_REFRESH_NAV_CSS = `
.mh-home-refresh-nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));isolation:isolate;gap:2px;flex:none;width:100%;box-sizing:border-box;min-height:50px;padding:3px 5px 1px;border-top:1px solid var(--mh-gold,#d8bb76);background:var(--mh-home-refresh-nav-bg,#263e33);color:var(--mh-home-refresh-nav-text,#f4ecd6)}
.mh-home-refresh-nav button{position:relative;display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:33px 12px;gap:4px;align-content:center;justify-items:center;min-width:0;min-height:53px;padding:0 1px 1px;border:1px solid transparent;border-radius:8px;background:transparent;color:inherit;line-height:1;cursor:pointer}
.mh-home-refresh-nav button [data-home-face-spot]{right:2px;top:-11px;width:22px;height:22px}
.mh-home-refresh-nav button span{white-space:nowrap;font-size:11px;font-weight:800;line-height:12px}
.mh-home-refresh-nav button img{display:block;align-self:end;width:46px;height:33px;max-width:100%;object-fit:contain;object-position:center bottom;pointer-events:none}
.mh-home-refresh-nav button[aria-current=page]{border-color:var(--mh-gold,#d8bb76);background:#50634a}
.mh-home-refresh-nav button:active:not(:disabled){transform:translateY(1px);background:#45553f}
.mh-home-refresh-nav button:focus-visible{outline:2px solid var(--mh-gold,#d8bb76);outline-offset:-2px}
.mh-home-refresh-nav button:disabled{opacity:.55;cursor:default}
/* 縦画面だけに出す画面(フレンド・図鑑・ランキング。社長 r1223-526「縦だけ出して公開」)。横持ちと「🔄横」では場所も取らない */
@media(orientation:landscape){.mh-home-refresh-nav.is-portrait-only{display:none}}
[data-mh-view-rotation="true"] .mh-home-refresh-nav.is-portrait-only{display:none}
/* Centered full-width docks only add any part of the horizontal safe inset their parent has not already reserved.
   The padded management, battle and rhythm shells, and the MonSuc portal, already own their insets. */
@media(orientation:landscape){
  .mh-home-refresh-nav:not(.mh-screen-shell > *):not([data-battle-system-select] > *):not([data-rhythm-mode-select] > *):not(.msx-wrap *){
    padding-left:max(5px,calc(5px + var(--mh-sa-left,0px) - (100vw - 100%)/2));
    padding-right:max(5px,calc(5px + var(--mh-sa-right,0px) - (100vw - 100%)/2));
  }
}
@media(max-width:355px),(orientation:landscape) and (max-height:450px){.mh-home-refresh-nav button{min-height:45px;grid-template-rows:27px 11px}.mh-home-refresh-nav button span{font-size:10px;line-height:11px}.mh-home-refresh-nav button img{width:38px;height:27px}}
`;
function HomeRefreshNav({ active = null, onNavigate = null, disabledIds = [], className = '', homeSpotClass = null }) {
  if (typeof onNavigate !== 'function') return null;
  return <nav data-home-refresh-nav className={`mh-home-refresh-nav ${className}`} aria-label="共通メニュー">
    <style>{HOME_REFRESH_NAV_CSS}</style>
    {HOME_REFRESH_NAV_ITEMS.map(({ id, icon, label }) => (
      <button key={id} type="button" data-home-refresh-destination={id} aria-label={label} aria-current={active === id ? 'page' : undefined}
        data-home-fac={active === 'home' && id !== 'home' ? (id === 'manage' ? 'management' : id) : undefined}
        data-home-assistant-life={active === 'home' && id === 'life' ? '' : undefined}
        className={active === 'home' && id !== 'home' && typeof homeSpotClass === 'function' ? homeSpotClass(id === 'manage' ? 'management' : id) : undefined}
        disabled={disabledIds.includes(id) || (id === 'life' && typeof assistantLifeEnabled === 'function' && !assistantLifeEnabled())}
        onClick={() => { if (active !== id) onNavigate(id); }}>
        <img src={icon} width="46" height="33" alt="" aria-hidden="true" draggable={false}/>
        <span>{label}</span>
        {active === 'home' && id !== 'home' && <i data-home-face-spot aria-hidden="true"/>}
      </button>
    ))}
  </nav>;
}
