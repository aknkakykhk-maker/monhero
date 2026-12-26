// 図鑑の立ち絵を動かすか(2026-09-24 ユーザー指示「そのページで動きを止めるか動かすかをワンタッチで決めれればおけ」
// 「デフォは動く」)。バトルの「待機中の動き」とは別に、図鑑のボタンだけで決める。
// 保存は新しいキー mh_dex_idle_motion_v1(true/false)。無い・壊れているときは動かす(true)
const DEX_IDLE_MOTION_KEY = 'mh_dex_idle_motion_v1';
// 一覧の表示域と上下およそ2行だけ絵を取り寄せる(軽量化・コーデックス1の差分)。詳細画面・血統の札は対象外。
// 取り寄せる前は同じ丸い枠だけを置き、一度出した絵は離れても消さない。
function DexListIcon({ children }) {
  const ref = React.useRef(null);
  const [show, setShow] = React.useState(typeof IntersectionObserver !== 'function');
  React.useEffect(() => {
    if (show) return;
    const el = ref.current;
    const root = el && el.closest('[data-dex-list]');
    if (!root) { setShow(true); return; }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        io.disconnect();
        setShow(true);
      }
    }, { root, rootMargin: '264px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [show]);
  return show
    ? children()
    : <span ref={ref} aria-hidden="true" data-dex-pending="" className="w-14 h-14 rounded-full overflow-hidden border border-amber-400/30 shrink-0 bg-black/40"/>;
}

const useDexIdleMotion = () => {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    let alive = true;
    storeGet(DEX_IDLE_MOTION_KEY, true).then(v => { if (alive) setMotion(v !== false); });
    return () => { alive = false; };
  }, []);
  const toggle = () => setMotion(prev => { const next = !prev; storeSet(DEX_IDLE_MOTION_KEY, next); return next; });
  return [motion, toggle];
};

// ==== 図鑑でマスモンの染色を見る(2026-09-24 ユーザー指示「図鑑の表示でマスモンで染色してるカラーも見れるようにしたい」) ====
// 同日「マスモン選択式にしたら？」「この画面で染色も出来てどんな色か見れるようにする機能もあるといいね」で作り替えた。
//   ・色の見本は、その種のマスモンを一覧から1体選んで決める(マスモンが増えても横に並び続けない)
//   ・「染めてみる」で、図鑑の中だけで好きな色を試せる
// どちらも見た目だけに使い、保存しない(図鑑を開き直す・ほかの種へ移ると元の色へ戻る)。
// 読み取りだけで、マスモンのデータには一切触れない。
//
// 選んでいる見本(dexColorKey)の形:
//   null            … 元の色
//   { masuId }      … そのマスモンの色(居なくなっていたら元の色)
//   { colors:[…] }  … 「染めてみる」で決めた色
const dexMasuListOf = (masuMons, monId) => {
  if (!Array.isArray(masuMons) || !monId) return [];
  const list = masuMons.filter(masu => masu && masu.baseId === monId);
  // 色を付けた子を先に出す(並びはマスモン一覧の順のまま)
  const colored = (masu) => { const c = getMasuColors(masu); return Array.isArray(c) && c.some(x => typeof x === 'string' && x); };
  return [...list.filter(colored), ...list.filter(masu => !colored(masu))];
};
const dexHasColors = (colors) => Array.isArray(colors) && colors.some(c => typeof c === 'string' && c);
// いま見本にしている配色(見つからなければ null=元の色)
const dexSelectedColors = (masuMons, monId, colorKey) => {
  if (!colorKey || typeof colorKey !== 'object') return null;
  // 「染めてみる」の色。変身前の姿がある子(フロリエル)は、変身前の色を colorsBefore に持つ(2026-12-20・保存しない)
  if (Array.isArray(colorKey.colors) || Array.isArray(colorKey.colorsBefore)) {
    const after = Array.isArray(colorKey.colors) ? colorKey.colors : [];
    const before = Array.isArray(colorKey.colorsBefore) ? colorKey.colorsBefore : [];
    if (!dexHasColors(after) && !dexHasColors(before)) return null;
    return typeof withMonsterBeforeColors === 'function' && before.length ? withMonsterBeforeColors(after, before) : after;
  }
  if (colorKey.masuId == null) return null;
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  const colors = masu ? getMasuColors(masu) : null;
  return dexHasColors(colors) ? colors : null;
};
// 見本の名前(ボタンに出す)
const dexColorLabel = (masuMons, monId, colorKey) => {
  if (!dexSelectedColors(masuMons, monId, colorKey)) return '元の色';
  if (Array.isArray(colorKey.colors)) return '染めてみた色';
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  return masu?.name || 'マスモン';
};
const DexColorSwatches = ({ colors }) => dexHasColors(colors)
  ? <span className="flex -space-x-1 shrink-0" aria-hidden="true">{colors.filter((c) => c && c !== MASU_COLOR_KEEP).slice(0, 8).map((c, i) => <span key={i} className="w-3.5 h-3.5 rounded-full border border-black/40" style={{ background: getColorSwatchHex(c) }}/>)}</span>
  : <span className="w-3.5 h-3.5 rounded-full border border-white/40 bg-gradient-to-br from-white/70 to-slate-500 shrink-0" aria-hidden="true"/>;
// 立ち絵の左右の列のボタンの文字。列の幅が狭い(スマホで90px前後)ので、記号と名前を2段に分け、
// 名前は折り返さない(「動きを止/める」のような切れ方をさせない)。text は「記号 名前」の形
const DEX_SIDE_MARK = Object.freeze({ '動きを止める': 'rest', '動かす': 'bolt', '攻撃アクション': 'attack', '染めてみる': 'brush' });
const DexSideLabel = ({ text }) => {
  const i = String(text).indexOf(' ');
  const icon = i > 0 ? text.slice(0, i) : '';
  const label = i > 0 ? text.slice(i + 1) : text;
  const mark = homeRefreshOn() ? DEX_SIDE_MARK[label] : null;
  return <>{mark?<GameMark id={mark} size={18}/>:icon&&<span className="text-[12px] leading-none" aria-hidden="true">{icon}</span>}<span className="text-[10px] leading-tight whitespace-nowrap">{mark&&label==='攻撃アクション'?<>攻撃<wbr/>アクション</>:label}</span></>;
};
// 立ち絵の左下に置く「色」のボタン。いまの見本の色と名前を出し、押すとマスモンの一覧を開く
const DexColorPickButton = ({ masuMons, mon, value, onOpen }) => (
  <button type="button" data-dex-color-open aria-label={`色の見本: ${dexColorLabel(masuMons, mon.id, value)}(押すとマスモンを選べます)`} onClick={() => { Audio_.se.tap(); onOpen(); }}
    className={`w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black active:scale-95 ${dexSelectedColors(masuMons, mon.id, value) ? 'border-amber-300 bg-amber-700 text-white' : 'border-white/15 bg-slate-900 text-amber-100/90'}`}>
    <span className="flex items-center gap-1 text-[10px] text-amber-200/90"><DexColorSwatches colors={dexSelectedColors(masuMons, mon.id, value)}/>色 ▾</span>
    <span className="block w-full truncate text-[10px] leading-tight">{dexColorLabel(masuMons, mon.id, value)}</span>
  </button>
);
// マスモンの一覧(色の見本を選ぶ)。その種のマスモンだけを出す。色を付けていない子は押せない
const DexMasuColorSheet = ({ masuMons, mon, value, onSelect, onClose }) => {
  const list = dexMasuListOf(masuMons, mon.id);
  const current = dexSelectedColors(masuMons, mon.id, value) ? value : null;
  const row = (key, on, disabled, icon, title, sub, onClick) => (
    <button key={key} type="button" data-dex-color-choice={key} aria-pressed={on} disabled={disabled} onClick={onClick}
      className={`w-full min-h-[56px] px-3 py-2 rounded-2xl border flex items-center gap-3 text-left active:scale-[.98] ${on ? 'border-amber-300 bg-amber-700/70' : 'border-white/10 bg-slate-900'} ${disabled ? 'opacity-45' : ''}`}>
      <span className="w-11 h-11 rounded-full overflow-hidden border border-white/20 bg-black/40 shrink-0 flex items-center justify-center">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-[13px] font-black text-white truncate">{title}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-slate-300 min-w-0">{sub}</span>
      </span>
      {on && <span className="shrink-0 text-amber-200 text-[11px] font-black">表示中</span>}
    </button>
  );
  // 見本の色は図鑑の立ち絵(変身後)に塗る色なので、変身前の姿がある子(フロリエル)も丸い絵は変身後にそろえる(並べた色の丸と絵の色が合うように)
  const faceSrc = typeof isMonsterBeforeArt === 'function' && isMonsterBeforeArt(mon.id, mon.iconUrl) ? (monsterAfterArtUrl(mon.id) || mon.imgUrl || mon.iconUrl) : (mon.iconUrl || mon.imgUrl);
  const face = (colors, alt) => <DyedMonsterImage baseId={mon.id} src={faceSrc} alt={alt} masuColors={dexHasColors(colors) ? colors : []} draggable={false} className="w-full h-full object-cover"/>;
  const pick = (key) => { Audio_.se.tap(); onSelect(key); onClose(); };
  return (
    <div data-dex-color-sheet className="fixed inset-0 flex items-end justify-center" style={{ position:'fixed', inset:0, backgroundColor:'rgba(0,0,0,0.8)', zIndex:31400 }}
      role="dialog" aria-modal="true" aria-label="色の見本にするマスモンを選ぶ" onClick={onClose}>
      <div className="w-full max-w-md max-h-[75dvh] flex flex-col rounded-t-3xl border-2 border-b-0 border-amber-500/70 bg-slate-950 p-4 gap-3"
        style={{ paddingBottom:'calc(1rem + env(safe-area-inset-bottom))' }} onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between shrink-0">
          <h3 className="text-sm font-black text-amber-100">色の見本にするマスモン</h3>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto mh-scroll space-y-1.5">
          {row('base', !current, false, face(null, mon.name), '元の色', <span>もとのイラストの色</span>, () => pick(null))}
          {Array.isArray(value?.colors) && dexHasColors(value.colors) && row('try', true, false, face(value.colors, '染めてみた色'), '染めてみた色', <><DexColorSwatches colors={value.colors}/><span>「染めてみる」で決めた色</span></>, () => pick(value))}
          {list.map(masu => {
            const colors = getMasuColors(masu);
            const has = dexHasColors(colors);
            const on = !!current && current.masuId != null && String(current.masuId) === String(masu.id);
            return row(`masu-${masu.id}`, on, !has, face(colors, masu.name || mon.name), masu.name || mon.name,
              has ? <><DexColorSwatches colors={colors}/><span className="truncate">このマスモンの色</span></> : <span>まだ色を付けていません</span>,
              () => pick({ masuId: masu.id }));
          })}
          {list.length === 0 && <p className="text-center text-[11px] font-bold text-slate-400 py-3">この種のマスモンはまだいません。「染めてみる」で好きな色を試せます。</p>}
        </div>
        <button type="button" onClick={onClose} className="shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]">閉じる</button>
      </div>
    </div>
  );
};
// 「染めてみる」。マスモンの染色と同じ色の選び方(DyeRegionColorControls)で、図鑑の中だけ色を試す。
// 決めた色は図鑑の立ち絵と攻撃アクションに使うだけで、保存もしないし染色アイテムも使わない
const DexTryDyeSheet = ({ mon, draft, onChange, onCustom, onApply, onReset, onClose, src = null, before = false }) => (
  <div data-dex-try-dye className="fixed inset-0 flex items-center justify-center p-4" style={{ position:'fixed', inset:0, backgroundColor:'rgba(0,0,0,0.9)', zIndex:31500,
    paddingTop:'calc(1rem + env(safe-area-inset-top))', paddingBottom:'calc(1rem + env(safe-area-inset-bottom))' }} role="dialog" aria-modal="true" aria-label={`${mon.name}を染めてみる`}>
    <div className="bg-slate-900 border-2 border-fuchsia-500 rounded-3xl p-4 w-full max-w-sm [@media(orientation:landscape)_and_(max-height:500px)]:max-w-3xl [@media(orientation:landscape)_and_(max-height:500px)]:p-3 flex flex-col gap-2.5 shadow-2xl max-h-full overflow-hidden">
      <div className="flex items-center justify-between shrink-0">
        <h3 className="text-sm font-black text-white">{homeRefreshOn()?'':'🎨 '}{mon.name}を染めてみる</h3>
      </div>
      {/* 高さ500px以下の横画面では、絵と注意書きを左、色の札とボタンを右に並べる。
          縦に積むと絵の枠だけで窓の半分を使い、色の札が1段しか見えなかった(2026-10-27 見回り・844×390) */}
      <div data-dex-try-dye-body className="flex-1 min-h-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:gap-3">
        <div className="shrink-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:w-[40%] [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0">
          <div className="h-36 shrink-0 flex items-center justify-center rounded-2xl bg-black/30 border border-white/5 [@media(orientation:landscape)_and_(max-height:500px)]:h-auto [@media(orientation:landscape)_and_(max-height:500px)]:flex-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0">
            {/* 変身前を見ているときは変身前の絵を、その色(変身前の5部位)で染める */}
            <DyedMonsterImage baseId={mon.id} src={src || mon.imgUrl || mon.iconUrl} alt={mon.name} masuColors={before&&typeof withMonsterBeforeColors==='function'?withMonsterBeforeColors([], draft):draft} draggable={false} className="h-full aspect-square max-w-full object-contain"/>
          </div>
          <div className="text-[10px] text-fuchsia-200 font-bold text-center shrink-0">見るだけの機能です。マスモンの色は変わらず、アイテムも使いません。</div>
          {dyeRegionCount(mon.id) === 1 && <div className="text-[9px] text-slate-400 font-bold text-center shrink-0">このモンスターは全身をまとめて染めます</div>}
        </div>
        <div className="flex-1 min-h-0 min-w-0 flex flex-col gap-2.5">
          <div className="flex-1 min-h-0 overflow-y-auto mh-scroll">
            <DyeRegionColorControls baseId={mon.id} colors={draft} onChange={onChange} onCustom={onCustom} count={src&&typeof dyeRegionCountForArt==='function'?dyeRegionCountForArt(mon.id, src):null}/>
          </div>
          <div className="flex gap-2 shrink-0">
            <button type="button" onClick={onReset} className="flex-1 min-h-[44px] bg-slate-800 text-slate-300 rounded-xl font-black text-xs">元の色に戻す</button>
            <button type="button" data-dex-try-apply onClick={onApply} className="flex-1 min-h-[44px] rounded-xl font-black text-xs bg-fuchsia-600 text-white active:scale-95">この色で見る</button>
          </div>
        </div>
      </div>
      <button type="button" onClick={onClose} className="shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]">閉じる</button>
    </div>
  </div>
);

// 図鑑だけの技棚。手前に技を出しすぎず、縦は舞台の下に二段、横は舞台の右に置く。
const DEX_SKILL_STAGE_CSS = `
[data-dex-skill-stage]{padding:8px;gap:6px;min-width:0}
[data-dex-skill-stage] .mh-screen-head{margin:0;padding-bottom:4px}
[data-dex-skill-stage] [data-attack-preview-stage]{flex:1 1 0;min-width:0;min-height:0;position:relative;isolation:isolate;overflow:hidden;border:1px solid #7c6950;border-radius:16px;background:#101a28}
[data-dex-skill-stage] [data-dex-detached-flower]{--dex-body-x:var(--dex-flower-x);--dex-body-y:var(--dex-flower-y);--dex-hit-x:var(--dex-flower-hit-x);--dex-hit-y:var(--dex-flower-hit-y);--dex-sheet-unit:var(--dex-flower-unit)}
[data-dex-skill-stage] [data-attack-preview-art]{position:absolute;left:var(--dex-body-x,50%);top:var(--dex-body-y,var(--dex-base-y,66%));width:var(--dex-body,176px);height:var(--dex-body,176px);transform:translate(-50%,-50%) scale(var(--dex-motion-fit,1));transform-origin:center}
[data-dex-skill-stage] [data-dex-skill-target]{position:absolute;pointer-events:none;left:var(--dex-hit-x,50%);top:var(--dex-hit-y,var(--dex-base-hit,48%));width:var(--dex-sheet-unit,120px);height:0;transform:translateX(-50%)}
[data-dex-skill-stage] .spm__gather{left:var(--dex-body-x,50%);top:var(--dex-body-y,var(--dex-base-y));scale:var(--dex-charge-fit,1)}
[data-dex-skill-stage] .spm__finish,[data-dex-skill-stage] .spm__shock{left:var(--dex-hit-x,50%);top:var(--dex-hit-y,var(--dex-base-hit));scale:var(--dex-impact-fit,1)}
[data-dex-skill-stage] .spm__finish:has(.fin-col,.fin-bolt,.fin-spike,.fin-fall){scale:var(--dex-column-fit,1)}
[data-dex-skill-stage] .spm__flash{--spm-tx:var(--dex-hit-x,50%);--spm-ty:var(--dex-hit-y,var(--dex-base-hit))}
[data-dex-skill-stage] .spm__shade{--spm-fx:var(--dex-body-x,50%);--spm-fy:var(--dex-body-y,var(--dex-base-y))}
[data-dex-skill-stage] .spm__band{top:6%;gap:6px;padding-inline:calc(10% + 8px)}
[data-dex-skill-stage] .spm__text{flex:1}
[data-dex-skill-stage] .spm__name{white-space:normal;overflow-wrap:anywhere;line-height:1.08}
[data-dex-skill-stage] .dex-skill-shelf{display:grid;gap:6px;flex:none;min-width:0}
[data-dex-skill-stage] .dex-skill-row{display:flex;align-items:stretch;gap:6px;min-width:0}
[data-dex-skill-stage] .dex-skill-strip{display:flex;flex:1;min-width:0;gap:6px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;overscroll-behavior:contain;scroll-snap-type:x proximity;align-items:stretch}
/* 縦の画面: 技の名前を1行にして段の高さに収め、縦には動かさない(2026-12-20 社長「縦にスライドしちゃう」) */
[data-dex-skill-stage] .dex-skill-strip .dex-skill-button{white-space:nowrap}
[data-dex-skill-stage] .dex-skill-button{min-width:44px;min-height:44px;flex:none;border:1px solid #494b52;border-radius:8px;padding:3px 9px;background:#242d39;color:#f1f2f4;font-size:13px;font-weight:800;line-height:1.18;scroll-snap-align:start}
[data-dex-skill-stage] .dex-skill-button small{display:block;font-size:11px;font-weight:700;line-height:1.3;color:#c7ced7}
[data-dex-skill-stage] .dex-skill-basic{width:72px;background:#39475b;border-color:#708296;box-shadow:inset 0 -2px #202937}
[data-dex-skill-stage] .dex-skill-row[data-kind=unique] .dex-skill-basic{background:#5c4934;border-color:#8c7454;box-shadow:inset 0 -2px #3d3025}
[data-dex-skill-stage] .dex-skill-button[aria-current=true]{border-color:#f3cf85;outline:1px solid #f3cf85;outline-offset:-2px;color:#ffe6a9}
[data-dex-skill-stage] .dex-skill-button:focus-visible{outline:2px solid white;outline-offset:-3px}
[data-dex-skill-stage] .dex-skill-button:active:not(:disabled){transform:translateY(1px)}
@media(orientation:landscape) and (min-width:540px){
  [data-dex-skill-stage]{display:grid;grid-template-columns:minmax(0,1fr) minmax(156px,31%);grid-template-rows:auto minmax(0,1fr);gap:8px}
  [data-dex-skill-stage] .mh-screen-head{grid-column:2;grid-row:1;flex-wrap:wrap;align-items:center}
  [data-dex-skill-stage] .mh-screen-head>div{flex-basis:100%}
  [data-dex-skill-stage] .mh-screen-head h2{font-size:16px}
  [data-dex-skill-stage] [data-attack-preview-stage]{grid-column:1;grid-row:1/3;height:100%}
  [data-dex-skill-stage] .dex-skill-shelf{grid-column:2;grid-row:2;display:flex;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px}
  [data-dex-skill-stage] .dex-skill-row{display:block}
  [data-dex-skill-stage] .dex-skill-basic{width:100%;text-align:left}
  [data-dex-skill-stage] .dex-skill-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,84px),1fr));overflow:visible;margin-top:4px;gap:4px}
  [data-dex-skill-stage] .dex-skill-strip{overflow:visible;touch-action:auto}
  [data-dex-skill-stage] .dex-skill-strip .dex-skill-button{min-width:0;padding:3px 4px;overflow-wrap:anywhere;white-space:normal}
}
`;
// 矩形を読むのは開いた時・舞台の寸法が変わった時だけ。再生中のコマ・座標・時間表は変更しない。
function useDexSkillStageFit(caster){
  const ref=React.useRef(null);
  React.useLayoutEffect(()=>{
    const el=ref.current;if(!el)return;
    const fit=()=>{
      const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
      // 剣士は左右へ刀を振り抜き、アーク系は全身のさらに上から光の雨が降る。
      const blade=caster==='KenshiMocchi'||caster==='Eiki',thunder=caster==='Pandora',rain=caster==='Ark'||caster==='Iblis'||caster==='Floriel';
      const body=Math.min(w*(blade ? .59 : .69),h*.54,330);
      let motion=Math.min(w/365,h/410,1.36);
      if(blade)motion=Math.min(motion,w/1000,(w/2-10-.468*body)/94);
      if(rain)motion=Math.min(motion,(h-body-24)/270);
      if(thunder)motion=Math.min(motion,(h-60)/655,w/480);
      // 描き下ろしの花は大きく咲く。術者を消さないよう、横は左右、縦は上下に分ける。
      const flower=caster==='Floriel',across=flower&&w>h*1.18;
      const attackerX=across ? w*.29 : w*.5,hitX=across ? w*.72 : w*.5;
      const sheet=Math.min(170,(2*Math.min(hitX,w-hitX)-16)/1.9,(h-16)/2.4,flower&&!across ? h*.24 : 170);
      const hit=Math.max(8+sheet*1.15,Math.min(h*(flower&&!across ? .25 : .48),h-8-sheet*1.2));
      const center=flower ? h-10-body/2 : Math.min(h-8-body/2,Math.max(hit+120*motion,rain?body/2+270*motion+12:0));
      const defaultHit=h*.48,defaultCenter=thunder ? Math.min(h*.73,h-8-body/2) : Math.min(h-8-body/2,Math.max(defaultHit+120*motion,rain?body/2+270*motion+12:0));
      const v={'--dex-flower-x':attackerX+'px','--dex-flower-hit-x':hitX+'px','--dex-flower-y':center+'px','--dex-flower-hit-y':hit+'px','--dex-flower-unit':sheet+'px',
        '--dex-body':(body/motion)+'px','--dex-base-y':defaultCenter+'px','--dex-base-hit':defaultHit+'px','--dex-motion-fit':motion,
        '--dex-impact-fit':Math.min(1,(w-16)/720,hit/205,(h-hit-8)/205),
        '--dex-column-fit':Math.min(1,(w-16)/470,(hit-8)/500),'--dex-charge-fit':Math.min(1,(w-16)/336,(h-center-8)/168)};
      Object.entries(v).forEach(([key,val])=>el.style.setProperty(key,String(val)));
    };
    fit();
    if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(fit);ro.observe(el);return ()=>ro.disconnect();}
    window.addEventListener('resize',fit);return ()=>window.removeEventListener('resize',fit);
  },[caster]);
  return ref;
}

function MonsterAttackPreviewScreen({ dexMonsterId, dexAttackPreview, unlockedMonsterIds, masuMons, dexColorKey, getAtkSkillLevels, getUniqueSkillLevels, onMissing, onBackToDetail, onStopPreview, onPlayPreview }) {
      const [game,setGame]=useState(dexTakeSkillGame); // どの遊びの技を見ているか(battle / success)。保存しない
      const [idleMotion]=useDexIdleMotion();
      const stageRef=useDexSkillStageFit(dexMonsterId);
      const monsters=dexMonsterList();
      const mon=monsters.find(m=>m.id===dexMonsterId)||null;
      if(!mon||!unlockedMonsterIds.includes(mon.id)){ onMissing(); return null; }
      const atkMotion=mon.atkMotion||'default';
      const playing=dexAttackPreview?.monsterId===mon.id?dexAttackPreview:null;
      const previewAnim=playing?playing.anim:null;
      const playingKind=playing?playing.kind:null;
      const backToDetail=()=>{onStopPreview();onBackToDetail();};
      // 再生そのもの(コマ送りのタイマーと世代管理)は MonsterHeroGame 側に残してある。
      // 進行中の setTimeout を画面のライフサイクルで止めると、演出が途中で固まるため
      const playAttackPreview=async(kind,skillName=null)=>{
        if(playingKind)return;
        await onPlayPreview(mon,kind,atkMotion,skillName);
      };
      // 技ごとに動きが違う子は、技を1つずつ選んで見られる(デバッグ画面と同じ部品。対象の子が増えれば自動で出る)
      const skillMotionLists=skillMotionListsOf(mon);
      const detachedFlower=mon.id==='Floriel' && !!playing?.skillName && typeof battleFxRenewOn==='function' && battleFxRenewOn()
        && ((typeof battleFxRenewFlorielKeyOf==='function' && !!battleFxRenewFlorielKeyOf(mon.id,playing.skillName,playingKind==='unique'))
          || (playingKind==='unique' && typeof battleFxRenewIsFlorielU6==='function' && battleFxRenewIsFlorielU6(mon.id,playing.skillName)));
      const play=(kind,name=null)=>{Audio_.se.tap();playAttackPreview(kind,name);};
      // 変身前の姿がある子(フロリエル)は、待っている間は変身前。技を再生すると変身後に替わり、その瞬間に光る(2026-12-20 社長「変身から見れるようにして」・バトルと同じ monsterBattleFormSrc)
      const previewHasForms=typeof monsterHasBeforeForm==='function'&&monsterHasBeforeForm(mon.id)&&!!mon.imgUrl;
      const previewFormSrc=previewHasForms&&typeof monsterBattleFormSrc==='function'?monsterBattleFormSrc(mon.id, mon.imgUrl, !!previewAnim):null;
      // その子に技が無い遊びは出さない(1つだけなら切り替えも出さない)
      const games=[{id:'battle',label:'モンヒロバトル'},...(dexMonsucHas(mon.id)?[{id:'success',label:'モンヒロサクセス'}]:[])];
      const gameNow=games.some(x=>x.id===game)?game:'battle';
      return <div data-mh-screen data-dex-skill-stage data-dex-skill-seg={games.length>1?gameNow:undefined} className={SCREEN_SHELL_CLASS}>
        <style>{DEX_SKILL_STAGE_CSS}{DEX_MONSUC_CSS}</style>
        <ScreenHead title={mon.name} accent="text-amber-100" note="攻撃アクション"
          onBack={backToDetail} backLabel="図鑑の詳細へ戻る" compact wrapTitle/>
        {games.length>1&&<div className="dxm-seg"><SegSwitch items={games} value={gameNow} aria-label="遊びの切り替え" onChange={(v)=>{if(v===gameNow)return;Audio_.se.tap();onStopPreview();setGame(v);}}/></div>}
        {gameNow==='success'?<DexMonsucTechs mon={mon} colors={dexSelectedColors(masuMons, mon.id, dexColorKey)} seen={unlockedMonsterIds}/>:<>
        <div ref={stageRef} data-attack-preview-stage data-dex-detached-flower={detachedFlower?'':undefined}>
          {/* 飛び道具・全身を一緒に収める。共通部品へは従来どおりの距離を渡す。 */}
          <div data-attack-preview-art>
            {/* 待機アニメ(翼の羽ばたきなど)もバトルと同じ場面で重ねる。持たない子は今までどおり1枚の絵 */}
            <BattleAttackMotionPreview image={mon.imgUrl?withMonsterIdleArt(mon.id, dexMonsterArtImage(mon, mon.name, false, dexSelectedColors(masuMons, mon.id, dexColorKey), previewFormSrc, previewHasForms), {enabled:idleMotion&&monsterIdleAllowedDuring(previewAnim), fill:true, own:true}):<DexMonsterArt mon={mon} alt={mon.name}/>} anim={previewAnim} baseId={mon.id}/>
          </div>
          {/* 固有技の再生には、バトルと同じ「必殺技の共通演出」(暗転・帯・閃光・フィニッシュ)も舞台の中へ重ねる */}
          {/* 技に専用の絵がある技(フロリエルの技・2026-12-19)は、バトルと同じ絵を舞台の上寄り(敵の居る辺り)に出す。ほかの技は今までどおり出さない */}
          <span data-dex-skill-target aria-hidden="true"/>
          {typeof BattleFxRenewPreloader==='function'&&<BattleFxRenewPreloader ids={[mon.id]}/>}
          {previewAnim&&typeof BattleFxRenewLayer==='function'&&<BattleFxRenewLayer anim={previewAnim} attackerId={mon.id} skillName={playing.skillName||null} only={typeof BATTLE_FX_RENEW_DEX_KINDS!=='undefined'?BATTLE_FX_RENEW_DEX_KINDS:['florielU6Charge','florielU6']} target="[data-dex-skill-target]"/>}
          {playingKind==='unique'&&previewAnim&&<SpecialMoveFx compact slotSkill={{slotIndex:-1,name:playing.skillName||mon.unique?.names?.[0]||'必殺技',type:'unique',sig:!playing.skillName}} attackAnim={previewAnim} mon={mon} ownerId={mon.id}/>}
        </div>
        <div className="dex-skill-shelf" data-skill-motion-picker role="group" aria-label="再生する技">
          {[['normal','通常攻撃'],['unique','固有技']].map(([kind,label])=>{
            const names=skillMotionLists?.find(row=>row[0]===kind)?.[2]||[];
            return <div key={kind} data-kind={kind} className="dex-skill-row">
              <PlateButton thin data-attack-preview-play={kind} className="dex-skill-button dex-skill-basic"
                aria-current={playingKind===kind&&!playing?.skillName?true:undefined} disabled={!!playingKind}
                onClick={()=>play(kind)}>{label}</PlateButton>
              {names.length>0&&<div className="dex-skill-strip mh-scroll" role="group" aria-label={kind==='unique'?'固有技の一覧':'通常技の一覧'}>
                {names.map((name,lvl)=><button type="button" key={name} data-skill-motion={name} data-monster-check-skill-motion={name}
                  className="dex-skill-button" aria-current={playingKind===kind&&playing?.skillName===name?true:undefined}
                  disabled={!!playingKind} onClick={()=>play(kind,name)}><span>{name}</span><small>Lv.{lvl}</small></button>)}
              </div>}
            </div>;
          })}
        </div></>}
      </div>;}

// モンスターのタイプの小さな印(確認待ちの試作 MONSTER_TYPES。切のときは何も出さない)
// compact … サブはアイコンだけ(図鑑の一覧のような狭い場所)
function MonsterTypeBadge({ monId, size = 'sm', compact = false }) {
  if (!monsterTypeProtoOn()) return null;
  const t = monsterTypeOf(monId);
  // key はメイン/サブで分ける(メインとサブが同じタイプの子で key がかぶると、図鑑で次の子へ移ったときに前の子の印が残る)
  const chip = (key, isSub) => {
    const d = MONSTER_TYPES[key];
    const iconOnly = isSub && compact;
    return (<span key={`${isSub ? 'sub' : 'main'}-${key}`} data-monster-type={key} data-monster-type-sub={isSub ? 'true' : undefined} title={`${isSub ? 'サブ' : 'メイン'}タイプ：${d.label}(${d.note})`}
      className={`inline-flex items-center gap-0.5 rounded-full border ${compact ? 'px-1' : 'px-1.5'} py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${isSub ? 'border-white/15 bg-white/5 text-slate-300' : 'border-amber-300/50 bg-amber-500/15 text-amber-100'}`}>
      <span aria-hidden="true">{homeRefreshOn()?<GameMark id={REFRESH_TYPE_MARK[key]||'shine'} size={12}/>:cardIconNode(d.icon, 10)}</span>{iconOnly ? <span className="sr-only">{d.label}</span> : d.label}</span>);
  };
  return <span data-monster-type-badge={monId} className={`inline-flex max-w-full flex-wrap items-center justify-center ${compact ? 'gap-0.5' : 'gap-1'}`}>{chip(t.main, false)}{t.sub && chip(t.sub, true)}</span>;
}

// 図鑑の札(入手済み・未入手・未実装)。一覧の区切りの見出しと、詳細の名前の下で同じ色を使う
const DEX_STATUS_STYLE = {
  owned: 'border-amber-300/60 bg-amber-500/15 text-amber-100',
  locked: 'border-sky-300/50 bg-sky-500/15 text-sky-100',
  draft: 'border-fuchsia-300/50 bg-fuchsia-500/15 text-fuchsia-100',
};
// announced: 実装予告を出した案の子。「未実装」の代わりに「近日実装」と出す(色は未実装と同じ)
const DexStatusTag = ({ status, size = 'sm', announced = false }) => {
  const found = DEX_ENTRY_STATUSES.find(s => s.id === status) || DEX_ENTRY_STATUSES[0];
  const def = announced && found.id === 'draft' ? { ...found, label:'近日実装' } : found;
  return <span data-dex-status-tag={def.id} className={`inline-flex items-center rounded-full border px-1.5 py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${DEX_STATUS_STYLE[def.id]}`}>{def.label}</span>;
};

// 図鑑の一覧のスクロールの位置(2026-10-29 社長「モンスターを開いて戻ると、一覧のいちばん上まで戻される」)。
// 詳細を開くと一覧は作り直されるので、画面の外で覚えておき、戻ったらそこへ戻す。保存はしない(読み込み直すと上から)。
// 覚えるのは札を押した瞬間。絞り込みが替わっていたとき・M/B管理へ戻ったときは上から
const dexListScrollMemo = { filter: null, top: 0 };
// 主血統の絞り込み。一覧と、詳細の左右の送りで同じ物を使う(詳細だけ全種を送って、絞り込みの外へ出ていた・2026-12-26 点検)
const dexFilterEntries = (entries, filter) => (!filter || filter === 'all' ? entries : entries.filter(mon => dexEntryLineageOf(mon).main.id === filter));
function MonsterDexScreen({ dexLineageFilter, unlockedMonsterIds, onSelectLineage, onOpenDetail, onBackToManagement }) {
      const monsters=dexMonsterList();
      const unlockedCount=monsters.filter(mon=>unlockedMonsterIds.includes(mon.id)).length;
      // 入手済み → 未入手 → 未実装 の順に、区切りの見出しを付けて並べる(2026-10-26 社長)
      const entries=dexScreenEntries(unlockedMonsterIds);
      const filters=dexScreenMainLineages();
      const shown=dexFilterEntries(entries,dexLineageFilter);
      // 4体以上なら、この描画の間だけ絵の道から種を引く表を作る(1〜3体は短い元の探索のまま・コーデックス3の差分)
      const idsByPath=shown.length>=4 && typeof monsterArtIdsByPath==='function' ? monsterArtIdsByPath() : null;
      const sections=DEX_ENTRY_STATUSES.map(s=>({...s,list:shown.filter(mon=>dexEntryStatusOf(mon,unlockedMonsterIds)===s.id)})).filter(s=>s.list.length>0);
      const chipClass=(on)=>`shrink-0 snap-start min-h-[44px] px-3 rounded-xl border text-[11px] font-black whitespace-nowrap active:scale-95 ${on?'bg-amber-600 border-amber-300 text-white':'bg-slate-900 border-white/10 text-amber-200/80'}`;
      return (
      <div data-mh-screen className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="モンスター図鑑" accent="text-amber-300" onBack={()=>{ dexListScrollMemo.top=0; onBackToManagement(); }} backLabel="M/B管理"/>
        <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="monsterDex" compact/></div>
        {/* 見た目(2026-12-06 r1206-006 束3): 金のグラデの帯と、その下の内訳の行を、牧場の絵の帯と木の札1行に。
            分母は図鑑に並ぶ全員(入手済み・未入手・未実装)。内訳も同じ札に並べる(AT-2611E-123) */}
        <MbBand plate={<><span data-dex-count>図鑑登録数 <b className="tabular-nums">{unlockedCount}</b> / {entries.length}</span><span data-dex-count-breakdown className="text-[11px]">{DEX_ENTRY_STATUSES.map(st=>{ const n=entries.filter(mon=>dexEntryStatusOf(mon,unlockedMonsterIds)===st.id).length; return n>0?`${st.label} ${n}`:null; }).filter(Boolean).join('・')}</span></>}/>
        {/* 選んだ札まで送ったとき、左はしに札の切れはし(「・」だけ)が残らないよう、札の頭で止める(2026-10-27 見回り) */}
        {/* 右端を薄くして、横に送れば続きがあると分かるようにする(AT-2611E-124: 右端の札が切れて読めず、流せることも分からなかった) */}
        <div className="shrink-0 w-full max-w-md mx-auto mb-2 flex gap-1.5 overflow-x-auto snap-x snap-mandatory pb-1" role="group" aria-label="主血統で絞り込む" data-dex-lineage-chips style={{WebkitMaskImage:'linear-gradient(to right,#000 82%,transparent)',maskImage:'linear-gradient(to right,#000 82%,transparent)'}}>
          <button type="button" aria-pressed={dexLineageFilter==='all'} onClick={()=>onSelectLineage('all')} className={chipClass(dexLineageFilter==='all')}>全て</button>
          {filters.map(lineage=>(
            <button key={lineage.id} type="button" aria-pressed={dexLineageFilter===lineage.id} onClick={()=>onSelectLineage(lineage.id)} className={chipClass(dexLineageFilter===lineage.id)}>{homeRefreshOn()&&lineageIconUrl(lineage)?<img src={lineageIconUrl(lineage)} alt="" draggable={false} loading="lazy"/>:null}{lineage.name}</button>
          ))}
          {/* いちばん右まで送り切っても札の頭で止まれるよう、最後に見えない余白を置く(無いと左はしに切れはしが残った)。
              幅は「列の幅 − 最後の札の幅 − 札のあいだ(6px)」。これで送り切った位置がちょうど最後の札の頭になる */}
          <span aria-hidden="true" className="shrink-0" ref={el=>{ if(!el||!el.parentElement||!el.previousElementSibling) return;
            el.style.width=`${Math.max(0, el.parentElement.clientWidth-el.previousElementSibling.offsetWidth-6)}px`; }}/>
        </div>
        <div data-dex-list className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto`}
          ref={el=>{ if(!el||el.dataset.dexScrollRestored) return; el.dataset.dexScrollRestored='1';
            if(dexListScrollMemo.filter===dexLineageFilter&&dexListScrollMemo.top>0) el.scrollTop=dexListScrollMemo.top; }}>
          {sections.map(section=>(
            <section key={section.id} data-dex-section={section.id} className="pb-3">
              {/* 区切りの見出し。数は「この区切りの数 / いま並んでいる全員」 */}
              <div className="flex items-center gap-2 mb-1.5">
                <DexStatusTag status={section.id} size="md"/>
                <span data-dex-section-count className="text-[11px] font-mono font-black text-amber-100 tabular-nums">{section.list.length}<span className="text-slate-400 text-[10px]">体</span></span>
                <span className="flex-1 h-px bg-amber-500/25" aria-hidden="true"/>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {section.list.map(mon=>{
                  const unlocked=section.id==='owned';
                  const iconSrc=mon.iconUrl||mon.imgUrl||'';
                  const category=unlocked?monsterCategoryOf(mon.id):null;
                  return (
                    <button key={mon.id} type="button" data-dex-entry data-dex-entry-status={section.id} aria-label={`${mon.name}の図鑑を見る`}
                      onClick={e=>{ const list=e.currentTarget.closest('[data-dex-list]');
                        dexListScrollMemo.filter=dexLineageFilter; dexListScrollMemo.top=list?list.scrollTop:0; onOpenDetail(mon.id); }}
                      className={`${MB_CARD_CLASS} is-tap min-h-[124px] ${section.id==='owned'?'':'opacity-80'}`}>
                      {/* 血統チップと同じ理由。丸く切り抜くと円の外側へかかる部分が切れるので、
                          少し縮めて中央へ置き、全身が円の中へ収まるようにする */}
                      <DexListIcon>{()=><DexMonsterIcon src={iconSrc} idsByPath={idsByPath}/>}</DexListIcon>
                      <div data-dex-entry-name data-len={mon.name.length>=8?'8':mon.name.length===7?'7':undefined} className="text-[11px] font-black truncate w-full text-center leading-tight text-amber-100">{mon.name}</div>
                      {unlocked
                        ? <div className="text-[10px] font-black text-amber-400/80 leading-tight">{monsterCategoryName(category)}</div>
                        : <DexStatusTag status={section.id} announced={dexDraftAnnounced(mon)}/>}
                      {unlocked&&<MonsterTypeBadge monId={mon.id} compact/>}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {shown.length===0&&<ScreenEmpty emoji="📖" lines={['この血統のモンスターはまだいません。']}/>}
        </div>
      </div>);}

function MonsterDexDetailScreen({ dexMonsterId, dexLineageFilter='all', dexTab, unlockedMonsterIds, masuMons, dexColorKey, onSelectColor, tryDyeDraft, onOpenTryDye, onTryDyeChange, onTryDyeCustom, onTryDyeReset, onCloseTryDye, getAtkSkillLevels, getUniqueSkillLevels, swipeRef, onMissing, onBackToList, onOpenAttackPreview, onSelectMonster, onSelectTab, onStopPreview }) {
      // 前後へ移る順も一覧と同じ(入手済み → 未入手 → 未実装。一覧で血統を絞っていれば、その中だけ)。未入手と未実装は、立ち絵・説明・血統だけを見せる
      const [idleMotion,toggleIdleMotion]=useDexIdleMotion();
      const allEntries=dexScreenEntries(unlockedMonsterIds);
      const filtered=dexFilterEntries(allEntries,dexLineageFilter);
      const monsters=filtered.some(m=>m.id===dexMonsterId)?filtered:allEntries; // ほかの入口から、絞り込みの外のモンスターを開いた時は全種
      const [colorSheetOpen,setColorSheetOpen]=useState(false); // 色の見本にするマスモンの一覧(開いているあいだだけ)
      // 変身前の姿がある子(フロリエル)は、ふだんは変身前で立たせ、切り替えで変身後も見る(2026-12-20 社長・バトルの「待機は変身前」と同じ)
      const [dexForm,setDexForm]=useState('before');
      const index=monsters.findIndex(m=>m.id===dexMonsterId);
      const mon=index>=0?monsters[index]:null;
      if(!mon){ onMissing(); return null; }
      const status=dexEntryStatusOf(mon,unlockedMonsterIds);
      const unlocked=status==='owned';
      const hasForms=typeof monsterHasBeforeForm==='function'&&monsterHasBeforeForm(mon.id)&&!!mon.imgUrl;
      const formNow=hasForms?dexForm:'after';
      const formSrc=hasForms?(formNow==='before'?(monsterBeforeArtUrl(mon.id)||null):(monsterAfterArtUrl(mon.id)||null)):null; // ふだんの絵(imgUrl)は変身前なので、変身後は formAfterImgUrl
      const {main,sub}=dexEntryLineageOf(mon);
      const category=dexEntryCategoryOf(mon);
      const categoryClass=category==='rare'?'bg-amber-600 text-white':category==='pure'?'bg-emerald-700 text-white':'bg-indigo-700 text-white';
      // 攻撃演出そのものは MONSTER_ATTACK_PREVIEW で再生する。ここでは立ち絵を静止で見せ、
      // 途中で移動・離脱したときに向こうの再生が残らないよう止める口だけ持つ
      const stopDexAttackPreview=onStopPreview;
      const go=(delta)=>{ if(monsters.length<2) return; stopDexAttackPreview(); const next=monsters[(index+delta+monsters.length)%monsters.length]; if(!next) return; onSelectMonster(next.id); Audio_.se.tap(); };
      // 血統1つぶんの見せ方。絵があるときだけ絵を出し、無い血統は名前だけにする
      const lineageChip=(lineage)=><DexLineageChip lineage={lineage} iconUrl={lineageIconUrl(lineage)} faceMon={(lineage && lineage.monId && typeof ALL_PLAYER_MONSTERS!=='undefined' && ALL_PLAYER_MONSTERS[lineage.monId])||null}/>;
      const tabs=[['basic','基本'],['stats','能力'],['skills','技']];
      const tab=tabs.some(([id])=>id===dexTab)?dexTab:'basic';
      // 図鑑の1行。値は左揃えにする。
      // 以前は text-right だったが、折り返すたびに行頭がずれて読みにくかった
      // (2026-09-08・ユーザー指摘「図鑑説明の文字の並びが悪い」。ザンの特性の効果は
      //  最終行が「撃」1文字だけになっていた)。1行に収まる短い値は flex の justify-between が
      //  右端へ寄せるので、text-right を外しても見た目は1pxも変わらない(実測で確認済み)。
      // 「特性の効果」のように必ず長くなる値だけは block:true でラベルを上に置き、
      // 幅いっぱいを使って行数を減らす(文字数で機械的に決めると、端末の幅しだいで
      //  同じ行の見た目が入れ替わってしまうため、呼ぶ側が明示する)
      const row=(label,value,{block=false}={})=>(
        block
          ? (
            <div className="border-b border-amber-500/15 py-1.5 last:border-b-0">
              <span className="block text-[10px] font-black text-amber-300/90">{label}</span>
              <span className="mt-1 block text-[11px] font-bold leading-relaxed text-white break-words">{value}</span>
            </div>
          )
          : (
            <div className="flex items-start justify-between gap-3 border-b border-amber-500/15 py-1.5 last:border-b-0">
              <span className="text-[10px] font-black text-amber-300/90 shrink-0">{label}</span>
              <span className="text-[11px] font-bold text-white min-w-0 break-words">{value}</span>
            </div>
          )
      );
      const skillPills=(list,accent)=>(
        <div className="grid grid-cols-2 gap-1.5">
          {list.map(skill=>(
            <div key={skill.lvl} className={`min-w-0 rounded-xl border px-2 py-1.5 ${accent}`}>
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-[11px] font-black text-white truncate min-w-0">{skill.name}</span>
                <span className="text-[10px] font-mono font-black text-amber-300 shrink-0">Lv.{skill.lvl}</span>
              </div>
              <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono font-black text-slate-400">
                <span className="text-red-300">威力{skill.power}</span><span className="text-amber-300">消費ガッツ{skill.guts}</span><span className="text-yellow-300">会心{skill.crit}%</span>
              </div>
            </div>
          ))}
        </div>
      );
      return (
      <div data-mh-screen className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="モンスター図鑑" accent="text-amber-300"
          onBack={()=>{stopDexAttackPreview();onBackToList();}} backLabel="図鑑一覧へ戻る"
          right={<span className="text-[11px] font-mono font-black text-amber-200/80 tabular-nums">{index+1} / {monsters.length}</span>}/>
        {/* 高さ500px以下の横画面(スマホの横持ち)では、上の絵の段と下の情報の欄を左右に並べる。
            縦に積むと絵の段だけで画面の半分を使い、名前の欄から下がはみ出していた(2026-10-27 見回り・844×390) */}
        <div data-dex-body className="flex-1 min-h-0 flex flex-col [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:items-center [@media(orientation:landscape)_and_(max-height:500px)]:gap-2">
        {/* 上半分: 立ち絵。左右のボタンと横スワイプで前後へ移る */}
        {/* 立ち絵の左右の空きに、前後へ移る矢印と操作ボタンを縦に並べる(2026-09-24 ユーザー指摘
            「ボタン追加してるから図鑑の説明画面が小さくなってる。両サイドの空いたスペース使って説明画面の縦幅は小さくしないで」)。
            以前は立ち絵の下に「動きを止める・攻撃アクション」「色」の2行を足していて、そのぶん下の情報カードが縮んでいた。
            そのあと「圧迫感ありすぎるからもうすこし下の縦幅縮めてもいいよ」で、この段を少し高くし(絵は少しだけ大きく)、
            ボタンと矢印のあいだと、下の情報カードとのあいだに余白を取った。
              左: 動きを止める / ← / 色(マスモンを選ぶ)
              右: 攻撃アクション / → / 染めてみる
            ボタンは立ち絵の枠(data-dex-art)の外の列に置くので、絵には重ならない。 */}
        <div data-dex-stage className="shrink-0 w-full max-w-md mx-auto flex items-center gap-1 px-1.5 py-1.5 h-[clamp(176px,26dvh,226px)] [@media(orientation:landscape)_and_(max-height:500px)]:w-[46%] [@media(orientation:landscape)_and_(max-height:500px)]:h-[clamp(176px,70dvh,240px)]"
          onTouchStart={e=>{swipeRef.current=e.touches&&e.touches[0]?e.touches[0].clientX:null;}}
          onTouchEnd={e=>{const from=swipeRef.current; swipeRef.current=null; if(from==null)return; const to=e.changedTouches&&e.changedTouches[0]?e.changedTouches[0].clientX:from; const dx=to-from; if(Math.abs(dx)>=48) go(dx<0?1:-1);}}>
          <div data-dex-side="left" className="relative z-10 flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1">
            {mon.imgUrl&&monsterIdleRigOf(mon.id)
              ? <button type="button" data-dex-idle-toggle aria-pressed={idleMotion} onClick={()=>{Audio_.se.tap();toggleIdleMotion();}}
                  className={`w-full max-w-[124px] min-h-[44px] px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black shadow-lg active:scale-95 ${idleMotion?'border-amber-300/60 bg-slate-950/85 text-amber-100':'border-white/20 bg-slate-800 text-slate-300'}`}>
                  <DexSideLabel text={idleMotion?'⏸ 動きを止める':'▶ 動かす'}/>
                </button>
              : <span className="min-h-[44px]" aria-hidden="true"/>}
            <button type="button" data-dex-prev aria-label="前のモンスター" disabled={monsters.length<2} onClick={()=>go(-1)} className="w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"><ChevronLeft size={22}/></button>
            {/* 色を変えて見る(マスモンを選んでその子の色) */}
            {unlocked
              ? <DexColorPickButton masuMons={masuMons} mon={mon} value={dexColorKey} onOpen={()=>setColorSheetOpen(true)}/>
              : <span className="min-h-[44px]" aria-hidden="true"/>}
          </div>
          {/* 立ち絵の枠。高さをここで決め、絵は枠に合わせて縮尺する。
              元画像は160px四方のものと1024px四方のものが混ざっており、
              寸法を指定しないと「小さい元画像はそのままの大きさ、大きい元画像は枠いっぱい」となって
              モンスターごとに見た目の大きさが2倍近く変わってしまう(ザンだけ極端に大きく見えた)。 */}
          <div data-dex-art data-dex-form={hasForms?formNow:undefined} className="relative shrink-0 aspect-square flex items-center justify-center" style={{height:'clamp(152px, 22dvh, 190px)'}}>
            {unlocked
              ? <DexMonsterIdleArt mon={mon} alt={mon.name} motion={idleMotion} colors={dexSelectedColors(masuMons, mon.id, dexColorKey)} src={formSrc}/>
              // 未入手・未実装も同じく待機アニメで動かす(2026-10-26 社長)。色は元の色だけ。
              // 立ち絵がまだ無い子(アンキロックスなど)は影で出す
              : mon.imgUrl
                ? <DexMonsterIdleArt mon={mon} alt={mon.name} motion={idleMotion} src={formSrc}/>
                : <DexMonsterArt mon={mon} alt="立ち絵のないモンスター" hidden/>}
            {hasForms&&typeof SegSwitch==='function'&&<span data-dex-form-switch className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20 w-[148px]">
              <SegSwitch items={DYE_FORM_ITEMS.slice().reverse()} value={formNow} onChange={(v)=>{Audio_.se.tap();setDexForm(v);}} aria-label="姿の切り替え"/>
            </span>}
          </div>
          {/* 攻撃アクションの入口。立ち絵の上に重ねると絵が隠れてしまうので、枠の外(右の列)に置く。
              演出は上へ大きく飛ぶため、ここでは再生せず専用画面(MONSTER_ATTACK_PREVIEW)へ移る */}
          <div data-dex-side="right" className="relative z-10 flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1">
            {unlocked
              ? <button type="button" data-dex-attack-preview onClick={()=>{stopDexAttackPreview();Audio_.se.tap();onOpenAttackPreview();}}
                  className="w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-cyan-300/60 bg-slate-950/85 font-black text-cyan-100 shadow-lg active:scale-95 flex flex-col items-center justify-center gap-0.5">
                  <DexSideLabel text="▶ 攻撃アクション"/>
                </button>
              : <span className="min-h-[44px]" aria-hidden="true"/>}
            <button type="button" data-dex-next aria-label="次のモンスター" disabled={monsters.length<2} onClick={()=>go(1)} className="w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"><ChevronRight size={22}/></button>
            {/* 図鑑の中だけで染めてみる */}
            {unlocked
              ? <button type="button" data-dex-color-try onClick={()=>{Audio_.se.tap();const cur=dexSelectedColors(masuMons, mon.id, dexColorKey);onOpenTryDye(formNow==='before'?((cur&&cur.colorsBefore)||[]):(cur||[]));}}
                  className="w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-fuchsia-400/60 bg-slate-950/85 font-black text-fuchsia-100 active:scale-95 flex flex-col items-center justify-center gap-0.5">
                  <DexSideLabel text="🎨 染めてみる"/>
                </button>
              : <span className="min-h-[44px]" aria-hidden="true"/>}
          </div>
        </div>
        {unlocked&&colorSheetOpen&&shellWindow(<DexMasuColorSheet masuMons={masuMons} mon={mon} value={dexColorKey} onSelect={onSelectColor} onClose={()=>setColorSheetOpen(false)}/>)}
        {unlocked&&Array.isArray(tryDyeDraft)&&shellWindow(<DexTryDyeSheet mon={mon} draft={tryDyeDraft} onChange={onTryDyeChange} onCustom={onTryDyeCustom} src={formSrc} before={formNow==='before'}
          onReset={()=>{Audio_.se.tap();onTryDyeReset();}} onClose={onCloseTryDye}
          onApply={()=>{Audio_.se.tap();
            // いま見ている姿の色だけ替え、もう一方の姿の色はそのまま残す(変身前の姿が無い子は今までどおり)
            const cur=dexSelectedColors(masuMons, mon.id, dexColorKey);
            const after=hasForms&&formNow==='before'?(cur?Array.from(cur):[]):tryDyeDraft.slice();
            const before=hasForms?(formNow==='before'?tryDyeDraft.slice():((cur&&cur.colorsBefore)||[])):[];
            onSelectColor(dexHasColors(after)||dexHasColors(before)?(hasForms?{colors:after,colorsBefore:before}:{colors:after}):null);onCloseTryDye();}}/>)}
        {/* 下半分: 情報カード */}
        <div className="flex-1 min-h-0 pt-3 [@media(orientation:landscape)_and_(max-height:500px)]:pt-0 [@media(orientation:landscape)_and_(max-height:500px)]:self-stretch [@media(orientation:landscape)_and_(max-height:500px)]:py-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-w-0">
          <div className="w-full max-w-md mx-auto h-full flex flex-col min-h-0 mhrc-dexcard rounded-2xl border border-amber-500/60 bg-gradient-to-b from-amber-950/50 to-slate-950 p-3">
            <div className="shrink-0 text-center text-[17px] font-black text-amber-100 truncate">{mon.name}</div>
            {unlocked&&monsterTypeProtoOn()&&<div data-dex-type-row className="shrink-0 mt-1 flex justify-center"><MonsterTypeBadge monId={mon.id} size="md"/></div>}
            {!unlocked&&<div data-dex-status-row className="shrink-0 mt-1 flex justify-center"><DexStatusTag status={status} size="md" announced={dexDraftAnnounced(mon)}/></div>}
            {/* 血統の行。血統名や区分の文字数で位置が動かないよう、
                左右のチップを同じ幅(1fr)の枠へ入れ、ラベル・×・区分は端と中央へ固定する */}
            <div data-dex-lineage-row className="shrink-0 mt-2 grid items-center gap-1.5" style={{gridTemplateColumns:'auto minmax(0,1fr) auto minmax(0,1fr) auto'}}>
              <span className="text-[10px] font-black text-amber-300 shrink-0">血統</span>
              {lineageChip(main)}
              <span className="text-[12px] font-black text-amber-300 shrink-0 text-center">×</span>
              {lineageChip(sub)}
              <span data-dex-category className={`shrink-0 min-w-[42px] text-center text-[10px] font-black px-1.5 py-1 rounded-full ${categoryClass}`}>{monsterCategoryName(category)}</span>
            </div>
            {/* 説明文。1行の子と3行の子でタブから下がまるごと動いてしまうため、
                3行ぶんの高さを必ず確保する(それより長い説明はこの枠の中で送る) */}
            <div data-dex-desc className="shrink-0 mt-2 overflow-y-auto mh-scroll text-[11px]" style={{height:'calc(1.625em * 3)'}}>
              {/* 社長が改行して決めた文(プラント・ミーア・パンドラ・ギンギライガー・アンキロックス)は、改行のまま出す。
                  以前は改行が空白になり、2行目が1行目の続きにつながっていた */}
              <p className="font-bold leading-relaxed text-slate-200 break-words whitespace-pre-line">{helpWrap(dexEntryDescription(mon))}</p>
            </div>
            {unlocked?(<>
              {/* 低い画面では札を丸ごと送る(42-refresh-c)。タブを押したら、その中身が見える所まで動かす */}
              <ScreenTabs className="mt-2 shrink-0" value={tab} onChange={id=>{onSelectTab(id);requestAnimationFrame(()=>{const body=document.querySelector('[data-dex-tab-body]'),card=body&&body.closest('.mhrc-dexcard');
                if(card&&card.scrollHeight>card.clientHeight+1) card.scrollTop+=body.previousElementSibling.getBoundingClientRect().top-card.getBoundingClientRect().top-8;});}}
                items={tabs.map(([id,label])=>({id,label,color:'#d97706'}))}/>
              <div data-dex-tab-body className="flex-1 min-h-0 overflow-y-auto mh-scroll pr-0.5">
                {tab==='basic'&&(<div data-dex-tab-basic>
                  {row('主血統', main.name)}
                  {row('副血統', sub.name)}
                  {row('区分', monsterCategoryName(category))}
                  {row('勇者特性', mon.trait||'なし')}
                  {row('特性の効果', mon.traitDesc||'特性なし', {block:true})}
                </div>)}
                {tab==='stats'&&(<div data-dex-tab-stats>
                  <div className="text-[10px] font-black text-amber-300/90 mb-1">その種の基礎能力（育てたマスモンの値ではありません）</div>
                  {row('ライフ', mon.baseHp)}
                  {row('ちから', mon.baseAtk)}
                  {row('丈夫さ', mon.baseDef)}
                  {row('ガッツ', mon.baseGuts)}
                  {/* 間合い適性の色は、マスモンの詳細やバトル画面と同じ決まりで塗る。
                      ここだけ琥珀色1色だったため、A・C・Dの違いが図鑑では見分けられなかった
                      (2026-09-13・ユーザー指摘「図鑑の距離適性の色がみんな同じになってる」)。
                      距離のラベルは RANGE_STYLES、ランクは DIST_APTITUDE_COLOR を使う。 */}
                  <div className="text-[10px] font-black text-amber-300/90 mt-2 mb-1">間合い適性</div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {RANGE_LABELS.map((label,i)=>{
                      const grade=(mon.distAptitude&&mon.distAptitude[i])||'C';
                      return (
                      <div key={label} className="flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-black/30 py-1.5 text-center">
                        <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${RANGE_STYLES[i].labelBg}`}>{label}</span>
                        <span className={`w-[86%] rounded-xl border py-0.5 text-[13px] font-mono font-black leading-none ${DIST_APTITUDE_COLOR[grade]||DIST_APTITUDE_COLOR.C}`}>{grade}</span>
                      </div>
                      );
                    })}
                  </div>
                </div>)}
                {tab==='skills'&&(<div data-dex-tab-skills className="space-y-2">
                  <DexMonsucDoor mon={mon} onOpen={()=>{stopDexAttackPreview();Audio_.se.tap();onOpenAttackPreview();}}/>
                  <div>
                    <div className="text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest">通常技</div>
                    {skillPills(getAtkSkillLevels(mon), 'border-white/10 bg-red-950/25')}
                  </div>
                  <div>
                    <div className="text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest">固有技（進化段階）</div>
                    {skillPills(getUniqueSkillLevels(mon), 'border-white/10 bg-amber-950/30')}
                    <div className="text-[11px] text-slate-300 font-bold leading-relaxed mt-1.5 italic break-words">"{mon.unique?.effectDesc||''}"</div>
                  </div>
                  {(()=>{
                    const heroExDef=typeof tacticsExDefOf==='function'?tacticsExDefOf(mon.id):null;
                    if(!heroExDef)return null;
                    // 勇者モンでないときに別のEXになる子(supportKey。2026-10-28 社長「オリヒメの共モンの時のEXスキルの内容がちが〜う」)は、
                    // 「勇者のとき」「共モンのとき」の2段で並べる。バトルで使う引き替えは 32-tactics-units.jsx の tacticsExRoleDefOf
                    const supportExDef=heroExDef.supportKey?tacticsExDefOf(heroExDef.supportKey):null;
                    const exRows=supportExDef?[[heroExDef,'勇者のとき'],[supportExDef,'供モンのとき']]:[[heroExDef,'']];
                    return <div className="flex flex-col gap-2">{exRows.map(([exDef,roleLabel])=>{
                    const durationLabel=exDef.duration==='turns'?`${exDef.turns}ターン`:({turn:'そのターン',wave:'そのWAVE',style:'再使用まで'}[exDef.duration]||String(exDef.duration||'—'));
                    return <div key={exDef.id||exDef.name} data-dex-ex-skill data-dex-ex-role={roleLabel||undefined} className="rounded-xl border border-violet-400/40 bg-violet-950/25 p-2"><div className="flex items-center justify-between gap-2"><div className="text-[10px] font-black text-violet-300 tracking-widest">EXスキル{roleLabel&&<span className="ml-1.5 rounded-full bg-violet-800/60 px-1.5 py-0.5 text-[9px] text-violet-100 tracking-normal">{roleLabel}</span>}</div><div className="text-[9px] font-black text-violet-200/80">タクティクス専用</div></div><div className="mt-0.5 text-[12px] font-black text-white">EX《{exDef.name}》</div><div className="mt-1 text-[10px] font-bold text-slate-200"><ExDescText text={exDef.desc}/></div><div className="mt-1.5 flex flex-wrap gap-1 text-[9px] font-black text-slate-300"><span className="rounded-lg bg-black/30 px-1.5 py-1">回数 <b className="text-white">{exDef.unlimited?'無制限':`${exDef.usesPerWave?'各WAVE ':'ラン'}${exDef.maxUses}回`}</b></span><span className="rounded-lg bg-black/30 px-1.5 py-1">効果時間 <b className="text-white">{durationLabel}</b></span><span className="rounded-lg bg-black/30 px-1.5 py-1">通常カード <b className="text-white">{exDef.withCards?'併用可':'併用不可'}</b></span></div></div>;
                    })}</div>;
                  })()}
                </div>)}
              </div>
            </>):(
              <div data-dex-closed className="flex-1 min-h-0 overflow-y-auto mh-scroll flex justify-center" style={{alignItems:'safe center'}}>
                <ScreenEmpty emoji={homeRefreshOn()?<RefreshMbSeal id={status==='draft'?'day':'lock'} size={34}/>:status==='draft'?'🛠️':'🔒'} lines={status==='draft'
                  ?['まだ仲間にできないモンスターです','能力・技・特性は、まだ記録されていません。']
                  :['まだ入手していないモンスターです','マーケットで円盤石を手に入れて解放すると、能力・技・特性が図鑑に記録されます。']}/>
              </div>
            )}
          </div>
        </div>
        </div>
      </div>);}
