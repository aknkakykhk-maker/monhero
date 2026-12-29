// ===== コンテンツごとの音量(2026-12-28 社長 r1226-337・355「この形で作る」) =====
// ビートクエスト専用の音量と、その窓・ボタン・ゲームの設定の「コンテンツごとの音量」の札。
//   ・最初は「ゲームに合わせる」。いまの聞こえ方のまま。「専用にする」を選んだ時だけ、4つのつまみの値をビートクエストの間に使う
//   ・保存は新しいキー mh_beat_quest_volume_v1 だけ。ゲームの音量(mh_bgm_volume・mh_se_volume)とモンヒロビートの設定(mh_rhythm_settings_v1)は、読むだけで書き換えない
//   ・値を使うのは 60-app.jsx(ビートクエストの画面と、そのお話を読む間だけ)。大きさの式は、100まではゲームの設定と同じ。曲だけは120まで上げられる(14-audio.jsx の questMix・r1226-414)
//   ・事件簿の音量は前からある物(mh_xmas_novel_volume_v1・79-screen-xmas-novel.jsx)。ここは窓の形だけを同じにして、値と読み書きは事件簿の関数をそのまま使う
// 体験版の記録を消す名簿(39-beat-quest-starter.jsx の BEAT_QUEST_RESET_KEYS)には入れない(音量は遊びの記録ではないので、消さない)
const BEAT_QUEST_VOLUME_KEY = 'mh_beat_quest_volume_v1';
const BEAT_QUEST_VOLUME_KINDS = Object.freeze([
  { k: 'bgm', label: '曲', note: 'お話・地図・戦い', max: 120 }, { k: 'beat', label: '演奏の曲', note: '叩く時', max: RHYTHM_VOLUME_MAX },
  { k: 'se', label: '効果音', note: '技・ボタン' }, { k: 'amb', label: '環境音', note: '風・水の音' },
]);
// 曲は120まで(100がゲームの設定の100と同じ大きさ。それより大きくしたい人のための20)。演奏の曲は、モンヒロビートの設定と同じ200まで持てる(100より上にしている人が専用にしても、下がらないように)
const contentVolumePct = (raw, spare, max = 100) => { const n = typeof raw === 'number' ? raw : NaN; return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : spare; };
// { v:1, own, bgm, beat, se, amb }。own … 専用にするか。値は 0〜100(bgm は 0〜120・beat は 0〜200)の整数か、まだ決めていない null(専用にした時に、その時のゲームの値を写す)
const beatQuestVolumeNormalize = (raw) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, out = { v: 1, own: src.own === true };
  BEAT_QUEST_VOLUME_KINDS.forEach(({ k, max = 100 }) => { out[k] = contentVolumePct(src[k], null, max); });
  return out;
};
const BEAT_QUEST_VOLUME = (() => {
  let now = beatQuestVolumeNormalize(null), loaded = false, touched = false, timer = null; const subs = new Set(), tell = () => subs.forEach((f) => f());
  const save = () => { if (timer) clearTimeout(timer); timer = null; void (async () => { try { await storeSet(BEAT_QUEST_VOLUME_KEY, now, false); } catch (e) { /* 書けない端末は、開いている間だけ効く */ } })(); };
  return {
    get: () => now,
    subscribe: (f) => {
      subs.add(f);
      if (!loaded) { loaded = true; void (async () => { try { const v = beatQuestVolumeNormalize(await storeGet(BEAT_QUEST_VOLUME_KEY, null, false)); if (!touched) { now = v; tell(); } } catch (e) { /* 読めない端末は、ゲームに合わせる */ } })(); }
      return () => subs.delete(f);
    },
    set: (next) => { touched = true; now = beatQuestVolumeNormalize(next); tell(); if (timer) clearTimeout(timer); timer = setTimeout(save, 300); },
    flush: () => { if (timer) save(); },
  };
})();
const useBeatQuestVolume = () => { const [, redraw] = useState(0); useEffect(() => { const off = BEAT_QUEST_VOLUME.subscribe(() => redraw((n) => n + 1)); redraw((n) => n + 1); return off; }, []); return BEAT_QUEST_VOLUME.get(); };
// ゲームの今の値。60-app.jsx が入れる(窓は、ビートクエストの深い所からも開くので、値を順に手渡さない)
let beatQuestVolumeGame = { bgm: 38, beat: 100, se: 34, amb: 34 };
const beatQuestVolumeGameSet = (v) => { beatQuestVolumeGame = v; };
// ビートクエストの間に使う値。専用でなければ null
const beatQuestVolumeOwn = (v) => (v && v.own ? Object.fromEntries(BEAT_QUEST_VOLUME_KINDS.map(({ k, max = 100 }) => [k, contentVolumePct(v[k], Math.min(max, beatQuestVolumeGame[k]), max)])) : null);

const CONTENT_VOLUME_CSS = `
.mhcv{position:fixed;inset:0;z-index:78500;display:grid;grid-template-rows:minmax(0,1fr);place-items:center;background:rgba(12,9,5,.62);padding:max(12px,var(--mh-sa-top,0px)) max(12px,var(--mh-sa-right,0px)) max(12px,var(--mh-sa-bottom,0px)) max(12px,var(--mh-sa-left,0px));container:mhcv / size;pointer-events:auto}
.mhcv-win{width:100%;max-width:390px;max-height:100%;display:flex;flex-direction:column;box-sizing:border-box;padding:6px 8px 8px;color:#fff4db;border:20px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-command-desk.png') 28 fill/20px;filter:drop-shadow(0 6px 10px #0009)}
.mhcv h3{flex:none;margin:0 0 8px;text-align:center;font:900 16px/1.3 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;color:#ffe9b8}
.mhcv .mhg-seg{flex:none}.mhcv .mhg-seg button{white-space:nowrap}
.mhcv-rows{display:grid;gap:4px 16px;margin:10px 0 8px;min-height:0;overflow:auto}
.mhcv-rows p{display:flex;align-items:baseline;gap:8px;margin:0;font-size:13px;font-weight:900}.mhcv-rows small{font-size:11px;font-weight:700;color:#d8c49b}.mhcv-rows strong{margin-left:auto;font-size:20px;line-height:1.1;font-variant-numeric:tabular-nums}
.mhcv-row>div>div:first-child,.mhcv-row [data-volume-value]{display:none}
.mhcv-row button{border-radius:12px;background:#2f4a3a;border:1px solid #7c6a3f;color:#ffedc1}
.mhcv-row [role=slider]>div{background:#1c140b;border-color:#6d5733}.mhcv-row [role=slider]>div>div:first-child{background:#d9a83c}.mhcv-row [role=slider]>div>div:last-child{border-color:#d9a83c;box-shadow:none}
.mhcv-rows[data-off]{opacity:.5;pointer-events:none}
.mhcv-close{flex:none;min-height:48px;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/16px/0 stretch;background:none;color:#ffedc1;font:900 13px/1 sans-serif}.mhcv-close:active{transform:translateY(2px);filter:brightness(.86)}
.mhcv-sub{flex:none;margin:0 0 6px;font-size:13px;line-height:1.3;font-weight:900;color:#ffe9b8}
.mhcv.ask{z-index:78600}.mhcv-ask{margin:0 0 8px;font-size:13px;line-height:1.6;font-weight:700}.mhcv-go{min-height:48px;border:1px solid #d98a6c;border-radius:6px;background:#7b2b20;box-shadow:0 3px 0 #3c120c;color:#fff0e2;font:900 13px/1 sans-serif;white-space:nowrap}.mhcv-go:active{transform:translateY(3px);box-shadow:none}.mhcv-foot2.yn{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:4px}
.mhcv-foot2{flex:none;display:grid;gap:6px}.mhcv-play{min-height:48px;padding:2px 8px;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill/12px/0 stretch;background:none;color:#ffedc1;font:900 13px/1.3 sans-serif;white-space:nowrap}.mhcv-play small{display:block;font-size:11px;font-weight:700;color:#d8c49b}.mhcv-play:active{transform:translateY(2px);filter:brightness(.86)}
@container mhcv (min-height:461px) and (max-height:570px){.mhcv-win[data-play]{padding-block:0 2px}.mhcv-win[data-play] h3{margin-bottom:2px}.mhcv-win[data-play] .mhcv-rows{margin:5px 0;gap:2px}.mhcv-foot2:has([data-beat-quest-reset]){grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.mhcv-foot2:has([data-beat-quest-reset])>.mhcv-close{grid-column:1 / -1}}
@container mhcv (max-width:340px){.mhcv .mhg-seg button{font-size:11px;padding-inline:4px}}
@container mhcv (max-height:460px){.mhcv-win{max-width:640px}.mhcv-rows{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.mhcv h3{margin-bottom:4px}.mhcv-close{align-self:center;min-width:220px}.mhcv-win[data-play]{padding-block:0 2px}.mhcv-win[data-play] .mhcv-rows{margin:4px 0;gap:2px 16px}.mhcv-win[data-play] h3{margin-bottom:2px}.mhcv-sub{margin:-22px 0 5px}.mhcv-foot2{grid-template-columns:minmax(0,1.4fr) minmax(0,1fr)}.mhcv-foot2:has([data-beat-quest-reset]){grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) minmax(0,.8fr)}.mhcv-foot2 .mhcv-close{align-self:stretch;min-width:0}.mhcv-foot2 button{min-height:44px}}
.mhcv-cards{display:grid;gap:10px}
.mhcv-cards .mhg-tap{position:relative;display:block;width:100%;height:112px;padding:0;overflow:hidden;border-radius:14px;text-align:left}
.mhcv-cards .mhcv-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.mhcv-cards .mhcv-logo{position:absolute;left:10px;top:8px;height:46px;width:auto;filter:drop-shadow(0 2px 4px #000a)}
.mhcv-cards .mhcv-foot{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 32px 8px 12px;background:rgba(8,20,18,.82);font-size:13px;font-weight:900;color:#fff4db;white-space:nowrap}.mhcv-cards .mhcv-foot b{color:#ffd76a}
.bqv-camp .bqv-mast [data-content-volume-open]{border:1px solid transparent;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 24 fill/9px stretch;border-radius:0}
@container bqcamp (max-width:359px){.bqv-camp .bqv-mast:has([data-content-volume-open]) :is(h1,h2){visibility:hidden}}
[data-rbto] header:has([data-content-volume-open]) [data-content-volume-open]{margin-left:auto}
@media (max-width:359px){[data-rbto] header:has([data-content-volume-open]){gap:4px!important}[data-rbto] header:has([data-content-volume-open])>button{padding-left:8px!important;padding-right:8px!important;white-space:nowrap}[data-rbto] header:has([data-content-volume-open])>h2{font-size:16px!important;white-space:nowrap}}
`;
// 窓。どこから開いても同じ形。kinds の順につまみを並べ、shown の値を出す。seg を渡すと、上に2択の切り替えが付く。sub は題の下の小見出し・play は閉じるの隣のボタン(ビートクエストのオプション)
const ContentVolumeWindow = ({ title, name, kinds, shown, off = false, seg = null, sub = '', play = null, onChange, onClose }) => windowOnTop(
  // お話の画面は押すと次へ進むので、窓の中を押した分は外へ伝えない(出す場所が別でも、押した合図は開いた所まで届く)
  <div className="mhcv" data-content-volume={name} role="dialog" aria-modal="true" aria-label={title} onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }} onPointerDown={(e) => e.stopPropagation()}>
    <ViewCss>{CONTENT_VOLUME_CSS}</ViewCss>
    <div className="mhcv-win" data-play={play ? '' : undefined}>
      <h3>{title}</h3>{sub ? <p className="mhcv-sub">{sub}</p> : null}{seg}
      <div className="mhcv-rows" data-off={off ? '' : undefined} inert={off ? '' : undefined}>
        {kinds.map(({ k, label, note, max = 100 }) => <div key={k} className="mhcv-row" data-content-volume-row={k}><p>{label}<small>{note}</small><strong>{shown[k]}</strong></p>
          <VolumeSlider label={label} icon={null} max={max} value={Math.min(max, shown[k])} onChange={(n) => onChange(k, contentVolumePct(Number(n), 0, max))} gradient="" thumbRing="" /></div>)}
      </div>
      {play ? <div className="mhcv-foot2">{play}{typeof BeatQuestResetButton === 'function' && <BeatQuestResetButton />}<button type="button" className="mhcv-close" data-content-volume-close onClick={onClose}>閉じる</button></div> : <button type="button" className="mhcv-close" data-content-volume-close onClick={onClose}>閉じる</button>}
    </div>
  </div>
);
// onPlay を渡すと「オプション」の窓になる(ビートクエストの入口の「オプション」・r1226-414)。上が専用の音量、下が今までのオプション(モンヒロビートと共通)への入口
const BeatQuestVolumeWindow = ({ onClose, onPlay = null }) => {
  const v = useBeatQuestVolume(), own = beatQuestVolumeOwn(v), last = useRef(v); last.current = v;
  // 演奏の曲の100より上は、ゲームか専用の値がもう100を超えている人にだけ出す。動かしている途中で幅が替わらないよう、開いた時に決める
  const [kinds] = useState(() => BEAT_QUEST_VOLUME_KINDS.map((x) => (x.k !== 'beat' || Math.max(beatQuestVolumeGame[x.k], v[x.k] || 0) > 100 ? x : { ...x, max: 100 })));
  useEffect(() => () => BEAT_QUEST_VOLUME.flush(), []);
  // 専用にした時、まだ決めていないつまみは、その時のゲームの値から始める(切り替えた瞬間に大きさが変わらない)
  const choose = (id) => BEAT_QUEST_VOLUME.set(id === 'own' ? { ...v, own: true, ...beatQuestVolumeOwn({ ...v, own: true }) } : { ...v, own: false });
  return <ContentVolumeWindow title={onPlay ? 'オプション' : 'ビートクエストの音量'} sub={onPlay ? 'ビートクエストの音量' : ''} name="beat-quest" kinds={kinds} shown={own || beatQuestVolumeGame} off={!own} onClose={onClose}
    seg={<SegSwitch value={own ? 'own' : 'game'} items={[{ id: 'game', label: 'ゲームに合わせる', attrs: { 'data-content-volume-seg': 'game' } }, { id: 'own', label: '専用にする', attrs: { 'data-content-volume-seg': 'own' } }]} onChange={choose} />}
    play={onPlay ? <button type="button" className="mhcv-play" data-beat-quest-play-options onClick={onPlay}>演奏の設定 ▶<small>モンヒロビートと共通</small></button> : null}
    onChange={(k, n) => BEAT_QUEST_VOLUME.set({ ...last.current, [k]: n })} />;
};
// 事件簿の窓(ゲームの設定から開く時)。読んでいる間の「音量」と同じ値・同じ保存
const CASEBOOK_VOLUME_NOTES = Object.freeze({ bgm: '大事な場面', se: '扉・足音・鐘', amb: '風・吹雪・暖炉', clock: '柱時計・選ぶ間' });
const CasebookVolumeWindow = ({ onClose }) => {
  const [v, setV] = useState(null), want = useRef(null), timer = useRef(null);
  const save = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; if (want.current) void xmasNovelVolumeStore(want.current); };
  useEffect(() => { let live = true; xmasNovelVolumeLoad().then((x) => { if (live && !want.current) setV(x); }); return () => { live = false; if (timer.current) save(); }; }, []);
  if (!v) return null;
  return <ContentVolumeWindow title="事件簿の音量" name="casebook" kinds={XMAS_NOVEL_VOLUME_KINDS.map(({ k, label }) => ({ k, label, note: CASEBOOK_VOLUME_NOTES[k] || '' }))} shown={v} onClose={onClose}
    onChange={(k, n) => { const next = xmasNovelVolumeNormalize({ ...(want.current || v), [k]: n }); want.current = next; setV(next); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(save, 300); }} />;
};
// 開くボタン。形は置く所の隣のボタンに合わせる(className・style)
const BeatQuestVolumeButton = ({ children = '音量', ...rest }) => {
  const [open, setOpen] = useState(false);
  return <><ViewCss>{CONTENT_VOLUME_CSS}</ViewCss><button type="button" data-content-volume-open aria-label="ビートクエストの音量" {...rest} onClick={(e) => { e.stopPropagation(); setOpen(true); }}>{children}</button>{open && <BeatQuestVolumeWindow onClose={() => setOpen(false)} />}</>;
};
// 戦いの頭の札に置く時。隣の「横画面」と同じ板
const beatQuestVolumeHeadButton = () => <BeatQuestVolumeButton className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center leading-none" style={{ paddingInline: 7 }}><span className="whitespace-nowrap text-[10px] font-black leading-none">音量</span></BeatQuestVolumeButton>;
// ゲームの設定の音量の画面に並べる札。使える物だけを出す(「準備中」は出さない・社長 r1226-355)。ビートクエストは、遊べる端末にだけ
const ContentVolumeCards = () => {
  const [open, setOpen] = useState(''), bq = useBeatQuestVolume(), quest = typeof beatQuestOpen === 'function' && beatQuestOpen(), novel = typeof xmasNovelVolumeLoad === 'function';
  if (!quest && !novel) return null;
  return <section className="mhs-slab" data-content-volume-cards><ViewCss>{CONTENT_VOLUME_CSS}</ViewCss><h3>コンテンツごとの音量</h3>
    <div className="mhcv-cards">
      {quest && <TapCard data-content-volume-card="beat-quest" aria-label="ビートクエストの音量" onClick={() => setOpen('quest')}><img className="mhcv-bg" style={{ objectPosition: '50% 60%' }} src="images/story-bg/bq_windmill_hill.webp" alt="" /><img className="mhcv-logo" src="images/ui/beat-quest-logo.webp" alt="" /><span className="mhcv-foot">ビートクエスト<b>{bq.own ? '専用の音量' : 'ゲームに合わせる'}</b></span></TapCard>}
      {novel && <TapCard data-content-volume-card="casebook" aria-label="事件簿の音量" onClick={() => setOpen('novel')}><img className="mhcv-bg" style={{ objectPosition: '50% 40%' }} src="images/story-bg/xmas_snowfield_cliff.jpg" alt="" /><span className="mhcv-foot">モンヒロ事件簿<b>専用の音量</b></span></TapCard>}
    </div>
    {open === 'quest' && <BeatQuestVolumeWindow onClose={() => setOpen('')} />}{open === 'novel' && <CasebookVolumeWindow onClose={() => setOpen('')} />}
  </section>;
};
