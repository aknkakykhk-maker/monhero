// 演奏の光・サビ・曲の終わりを、実機で前と見比べる欄(モンヒロビート デバッグ → 設定・記録。演奏中の表示「刃」の欄の隣)
// 公開の印(RHYTHM_LIGHT_RELEASE・RHYTHM_SCENE_LIGHT_RELEASE)とは別に、この端末だけで切り替える。プレイヤーの通常プレイには出ないので、更新履歴・ヘルプには載せない
const RhythmLightDebugPanel=()=>{
  const [pref,setPref]=useState(()=>rhythmLightPreference()),base=RHYTHM_LIGHT_RELEASE&&RHYTHM_SCENE_LIGHT_RELEASE?'新しい物':RHYTHM_LIGHT_RELEASE||RHYTHM_SCENE_LIGHT_RELEASE?'一部だけ新しい物':'前の物';
  return <section data-rhythm-light-panel className="mb-3 rounded-2xl border border-cyan-400/40 bg-cyan-950/20 p-3"><h3 className="text-xs font-black text-cyan-200">演奏の光・サビ・曲の終わり</h3><p className="mt-1 text-[10px] font-bold leading-relaxed text-cyan-100/80">叩いたときの光・サビで光る道のふち・曲の終わりの月蝕の見た目だけを替えます（判定・点は同じ）。光とサビは、描画方式が「月蝕」のときに出ます。次の演奏から効きます。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">{[['',`既定（${base}）`],['on','新しい物（全部）'],['hit','叩いた光だけ'],['scene','サビと終わりだけ'],['off','前の物']].map(([value,label])=><button key={value||'default'} type="button" data-rhythm-light-pref={value||'default'} aria-pressed={pref===value} onClick={()=>setPref(rhythmLightSetPreference(value))} className={`min-h-[44px] rounded-xl px-2 text-[11px] font-black ${pref===value?'bg-cyan-400 text-slate-900':'border border-white/20 bg-slate-900 text-slate-200'}`}>{label}</button>)}</div></section>;
};
