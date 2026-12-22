// ===== 演奏の見せ場(叩いた時の光・サビ・曲の終わり)の見比べ用の切り替え。デバッグ設定に出す =====
// 光そのものは 30-rhythm-hit-light.jsx と 30-rhythm-scene-light.jsx(検査がそのまま読むので、画面の書き方はここへ分ける)
// デバッグ設定の切り替え(この端末だけの印)。演奏を始め直すと効く
function RhythmStageLightSwitch(){
  const [hit,setHit]=useState(()=>rhythmHitLightPreference()),[scene,setScene]=useState(()=>rhythmSceneLightPreference());
  const row=(name,choices,value,set)=><div className="mt-2 grid grid-cols-3 gap-2" data-rhythm-stage-light-row={name}>{choices.map(([v,label])=><button key={v||'off'} type="button" aria-pressed={value===v} data-rhythm-stage-light-pick={v||'off'} onClick={()=>set(v)} className={`min-h-[44px] rounded-xl text-[11px] font-black ${value===v?'bg-indigo-600 text-white ring-2 ring-indigo-200':'bg-slate-800 text-slate-300'}`}>{label}</button>)}</div>;
  return <section data-rhythm-stage-light-switch className="mb-3 rounded-2xl border border-indigo-400/50 bg-indigo-950/25 p-3"><h3 className="text-xs font-black text-indigo-100">演奏の見せ場(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-indigo-200/80">上の段は叩いた時の光、下の段はサビと曲の終わりの光です。点・判定・譜面は変わりません。WebGL で描いている時だけ効き、演奏を始め直すと替わります。</p>
    {row('hit',RHYTHM_HIT_LIGHT_CHOICES,hit,v=>setHit(rhythmHitLightSetPreference(v)))}
    {row('scene',RHYTHM_SCENE_LIGHT_CHOICES,scene,v=>setScene(rhythmSceneLightSetPreference(v)))}
  </section>;
}
