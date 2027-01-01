// ==== 画面: ラン開始まわりのえらぶ画面(スキップ / 勇者モン・供モンえらび) ====
//
// MonsterHeroGame から切り出した17本目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-11)。
// スキップ券の一連(えらぶ→最終確認→専用リザルト)と、ランの中でモンスターを選ぶ4画面。
//
// 【この一群ならではの注意】
// ・勇者モンえらび(PICK_HERO)と供モンえらび(PICK_ALLY)は元から1つのブロックで、
//   中で 21 箇所ぶん出し分けている。画面は gameState を知らない約束(ui/screen-parts-check)なので、
//   出し分けは pickMode('hero' / 'ally')という props に置き換えてある。**条件の綴りだけの違い**で、
//   要素・文言・並びは1文字も変えていない
// ・スキップの最終確認(SkipConfirmDialog)は gameState を持たない兄弟ブロック。
//   置き去りにすると「えらぶ画面だけ移って確認が本体に残る」ことになるので一緒に持ってくる
// ・進行フラグを戻すタイマー(SCREEN_EFFECTS_MAP.md の「進行」)は、この一群では
//   すべてハンドラの中にあり本体へ残る。画面の中に setTimeout は1つも無い
function SkipPickScreen({
  changeSkipCount, closeBattleSkip, difficulty, getActiveMonsterList, getMasuBondLevel,
  getUnlockedBaseMonsterList, ownedItems, setSkipConfirmOpen, setSkipPickTab, skipClearSlot,
  skipFlow, skipFlowCount, skipMaxCount, skipMonKey, skipPickMon, skipPickTab,
}) {

    const item=BREEDER_MARKET_ITEMS.find(i=>i.id===skipFlow.itemId);
    const label=DIFFICULTY_SETTINGS[skipFlow.difficulty]?.label||skipFlow.difficulty;
    const list=skipPickTab==='base'?getUnlockedBaseMonsterList():getActiveMonsterList();
    const chosen=[skipFlow.hero,...(skipFlow.allies||[])].filter(Boolean);
    const chosenKeys=new Set(chosen.map(skipMonKey));
    const slotLabels=['勇者モン','供モン1','供モン2','供モン3'];
    const slotMons=[skipFlow.hero,...(skipFlow.allies||[])];
    const countGuard=useCountGuard(); // 枚数の欄が空・0 のあいだは決めさせない(41-screen-ui.jsx)
    return(
    <div style={{position:'absolute',inset:0,backgroundColor:'#020617',zIndex:30000,containerType:'size',
      paddingLeft:'var(--mh-sa-left,0px)',paddingRight:'var(--mh-sa-right,0px)'}}>
      <style>{`
        /* 一覧が高さ0になるのを防ぐ。低い横画面では左に選んだ仲間、右に候補と枚数を置く。 */
        @container (max-height:640px){
          [data-skip-pick]{padding:6px 10px}
          [data-skip-head] h2{font-size:15px;letter-spacing:.025em;line-height:1.25;flex:1}
          [data-skip-head] > div{display:none}
          [data-skip-tabs] > button{padding-block:4px;min-height:44px}
          [data-skip-list]{min-height:100px;margin-top:4px}
          [data-skip-list] button{padding:4px;gap:2px}
        }
        @container (min-width:470px) and (max-height:600px) and (orientation:landscape){
          [data-skip-pick]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:auto minmax(108px,1fr) auto;column-gap:12px}
          [data-skip-side]{grid-row:1/-1}
          [data-skip-tabs]{margin-top:0}
        }
        /* 横568で左右に切り欠きがあるときも、数の入力欄を残す。 */
        @container (min-width:470px) and (max-width:559px) and (orientation:landscape){
          [data-skip-side] .grid > button{min-width:0;padding-inline:1px}
          [data-skip-actions]{position:relative}
          [data-skip-count-label]{padding-left:44px;text-align:right}
          [data-skip-count-title]{position:absolute;top:8px;left:0}
        }
      `}</style>
      <div data-skip-pick className="h-full p-4 pt-6 flex flex-col overflow-y-auto mh-scroll">
        <div data-skip-side className="shrink-0 min-w-0">
          <div data-skip-head className="mb-2 flex items-center justify-between gap-1 px-2 shrink-0"><button type="button" aria-label="戻る" onClick={closeBattleSkip} className="mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90"><ArrowLeft size={20}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button><h2 className="min-w-0 text-center text-lg font-black italic text-teal-400 uppercase tracking-widest">スキップ・{label}</h2><div className="w-[76px]"/></div>
          <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="skipPick" compact/></div>
          <div className="w-full max-w-md mx-auto shrink-0">
            <div className="grid grid-cols-4 gap-1.5">
              {slotLabels.map((sl,idx)=>{const mon=slotMons[idx];return(
                <button key={sl} disabled={!mon} onClick={()=>skipClearSlot(idx)} className={`rounded-2xl border-2 p-1.5 flex flex-col items-center gap-1 ${mon?'border-teal-400 bg-teal-950/50 active:scale-95':'border-dashed border-slate-700 bg-slate-900/50'}`}>
                  <span className={`text-[10px] font-black uppercase ${idx===0?'text-amber-300':'text-slate-400'}`}>{sl}</span>
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-white/10 flex items-center justify-center bg-black/30">{mon?(mon.imgUrl?<DyedMonsterImage artRoom={1} baseId={mon.id} src={mon.imgUrl} alt={mon.name} masuColors={mon.colors} className="w-full h-full object-contain"/>:<span className="text-lg">{mon.emoji}</span>):<span className="text-slate-600 text-lg">＋</span>}</div>
                  <span className="text-[10px] font-black text-white truncate w-full text-center">{mon?mon.name:'未選択'}</span>
                </button>);})}
            </div>
            <div className="text-[10px] text-slate-300 font-bold mt-1 px-1 text-center" style={JA_LABEL_STYLE}>{jaWrap('上のわくをタップすると外せます。絆経験値が入るのはマスモンだけです')}</div>
          </div>
        </div>
        <div data-skip-tabs className="flex gap-1.5 mt-2 w-full max-w-md mx-auto shrink-0">
          {[['roster','編成'],['base','ベースモン']].map(([key,tabLabel])=>(
            <button key={key} onClick={()=>setSkipPickTab(key)} aria-pressed={skipPickTab===key} className={`flex-1 min-h-[38px] rounded-2xl font-black text-[12px] border-2 active:scale-95 ${skipPickTab===key?'bg-teal-600 border-teal-300 text-white':'bg-slate-900 border-slate-700 text-slate-400'}`}>{tabLabel}</button>
          ))}
        </div>
        <div data-skip-list className="flex-1 overflow-y-auto mh-scroll w-full max-w-md mx-auto min-h-[114px] mt-2">
          <div className="grid grid-cols-3 gap-2 pb-4">
            {list.map(mon=>{const used=chosenKeys.has(skipMonKey(mon)); const full=chosen.length>=4; return(
              <button key={skipMonKey(mon)} disabled={used||full} onClick={()=>skipPickMon(mon)} className={`rounded-2xl border-2 p-2 flex flex-col items-center gap-1 ${used?'border-teal-500 bg-teal-950/40 opacity-50':'border-slate-800 bg-slate-900 active:scale-95'} disabled:opacity-40`}>
                <div className="w-12 h-12 rounded-full overflow-hidden border border-white/10 flex items-center justify-center bg-black/30">{mon.imgUrl?<DyedMonsterImage artRoom={1} baseId={mon.id} src={mon.imgUrl} alt={mon.name} masuColors={mon.colors} className="w-full h-full object-contain"/>:<span className="text-2xl">{mon.emoji}</span>}</div>
                <div className="text-[10px] font-black text-white truncate w-full text-center">{mon.name}</div>
                <div className="text-[10px] font-black">{mon.masuId?<span className="text-pink-300">絆Lv.{getMasuBondLevel(mon.masuId).level}</span>:<span className="text-slate-400">マスモン未登録</span>}</div>
              </button>);})}
          </div>
        </div>
        <div data-skip-actions className="w-full max-w-md mx-auto shrink-0 pt-2">
          <div data-skip-count-label className={`text-[10px] font-bold text-center mb-1 ${countGuard.note?'text-red-300':'text-slate-400'}`} role={countGuard.note?'alert':undefined}>{countGuard.note?'1枚以上を入れてください':`${item?.name} 所持数 ${ownedItems[skipFlow.itemId]||0} 枚`}</div>
          {/* まとめて使う枚数。1周ぶんの報酬×枚数をまとめて受け取れる */}
          {(()=>{const max=skipMaxCount(skipFlow.itemId);const n=skipFlowCount();return(
            <div className="flex items-center gap-1 mb-2">
              <span data-skip-count-title className="text-[10px] font-black text-slate-400 shrink-0">使う枚数</span>
              <button disabled={n<=1} onClick={()=>changeSkipCount(n-1)} aria-label="使う枚数を1枚減らす" className="shrink-0 w-11 h-11 rounded-xl bg-slate-800 text-white font-black text-lg active:scale-95 disabled:opacity-30">−</button>
              {/* 枚数は直接打ち込める(2026-10-20 社長「クイックでのスキップチケットも直接入力できるようにして」) */}
              <div className="flex flex-1 min-w-0 items-center justify-center gap-1"><CountInput value={n} max={max} onChange={changeSkipCount} unit="枚" label="使う枚数" onShort={countGuard.onShort} className="w-16" dataAttrs={{'data-skip-count-input':true}}/><span className="shrink-0 text-[10px] font-black text-slate-400">/ {max}枚</span></div>
              <button disabled={n>=max} onClick={()=>changeSkipCount(n+1)} aria-label="使う枚数を1枚増やす" className="shrink-0 w-11 h-11 rounded-xl bg-slate-800 text-white font-black text-lg active:scale-95 disabled:opacity-30">＋</button>
              <button disabled={n>=max} onClick={()=>changeSkipCount(max)} className="shrink-0 h-11 px-3 rounded-xl bg-slate-700 text-white font-black text-[11px] active:scale-95 disabled:opacity-30">全部</button>
            </div>
          );})()}
          <button disabled={!skipFlow.hero} {...countGuard.press} onClick={countGuard.guard(()=>setSkipConfirmOpen(true))} className="w-full min-h-[52px] rounded-2xl bg-teal-600 text-white font-black text-sm uppercase shadow-lg active:scale-[.98] disabled:bg-slate-800 disabled:text-slate-500">決定</button>
        </div>
      </div>
    </div>);
}

function SkipConfirmDialog({
  difficulty, executeBattleSkip, ownedItems, setSkipConfirmOpen, skipFlow, skipFlowCount,
}) {
const item=BREEDER_MARKET_ITEMS.find(i=>i.id===skipFlow.itemId); const useCount=skipFlowCount(); return(
    <ConfirmSheet label={`${item?.name}を${useCount}枚使いますか？`} title={<><span className="whitespace-nowrap">{item?.name}</span>を<wbr/><span className="whitespace-nowrap">{useCount}枚使いますか？</span></>} zIndex={41000} outside={false} confirmLabel="はい" cancelLabel="いいえ" onConfirm={executeBattleSkip} onCancel={()=>setSkipConfirmOpen(false)}
      message={`${DIFFICULTY_SETTINGS[skipFlow.difficulty]?.label} を最後まで進めた扱いで、経験値とダイヤを${useCount}周ぶん受け取ります`}>
      <div className="mh-win-item mt-3"><span className="pic">{homeRefreshOn()&&item&&itemMarkOf(item.id)?<ItemSeal id={item.id}/>:<span className="text-3xl">{item?.emoji}</span>}</span><span className="nm">所持数</span><b>{ownedItems[skipFlow.itemId]||0}枚 → {Math.max(0,(ownedItems[skipFlow.itemId]||0)-useCount)}枚</b></div>
    </ConfirmSheet>);
}

function SkipResultScreen({
  difficulty, onClose, ownedItems, skipAnimPhase, skipResult,
}) {
  return (

    <div style={{position:'absolute',inset:0,backgroundColor:'#020617',zIndex:30000}} className="absolute inset-0 p-4 pt-6 flex flex-col overflow-hidden">
      <div className="flex-1 min-h-0 overflow-y-auto mh-scroll w-full max-w-sm mx-auto">
        <div className="text-center py-4">
          <div className="text-5xl mb-1" style={{animation:'idleSpark 900ms ease-in-out infinite'}}>{skipResult.itemEmoji}</div>
          <div className="text-[10px] font-black tracking-[.3em] text-teal-400 uppercase">Skip Complete</div>
          <div className="w-full max-w-sm mx-auto mt-3 text-left"><AssistantBubble scene="skipResult" compact/></div>
          <h2 className="text-2xl font-black italic text-white mt-1">{DIFFICULTY_SETTINGS[skipResult.difficulty]?.label} 突破！</h2>
          <div className="text-[10px] text-slate-400 font-bold mt-1">{skipResult.itemName} を<wbr/><span className="whitespace-nowrap">{skipResult.count||1}枚使いました</span><wbr/><span className="whitespace-nowrap">（残り {ownedItems[skipResult.itemId]||0}枚）</span></div>
          <div className="mt-3 flex items-center justify-center gap-2">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-teal-400 flex items-center justify-center bg-black/40">{skipResult.heroImgUrl?<DyedMonsterImage artRoom={1} baseId={skipResult.heroBaseId} src={skipResult.heroImgUrl} alt={skipResult.heroName} masuColors={skipResult.heroColors} className="w-full h-full object-contain"/>:<span className="text-3xl">{skipResult.heroEmoji}</span>}</div>
            <div className="text-left"><div className="text-[9px] text-slate-500 font-black uppercase">勇者モン</div><div className="text-sm font-black text-white">{skipResult.heroName}</div></div>
          </div>
        </div>
        <div className={`space-y-2 transition-all duration-500 ${skipAnimPhase>0?'opacity-100 translate-y-0':'opacity-0 translate-y-3'}`}>
          <div className="bg-black/40 rounded-2xl border border-amber-500/30 p-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className="text-[11px] font-black text-amber-300 flex items-center gap-1 shrink-0 whitespace-nowrap"><Sparkles size={13}/>ダイヤ</span>
            <span className="min-w-0 ml-auto text-right font-mono font-black text-white text-sm [overflow-wrap:anywhere]">{skipResult.goldBefore.toLocaleString()} → {skipResult.goldAfter.toLocaleString()} <span className="text-amber-300">(+{skipResult.goldGain.toLocaleString()})</span></span>
          </div>
          <div className="bg-black/40 rounded-2xl border border-indigo-500/30 p-3">
            <div className="flex items-center justify-between mb-1"><span className="text-[11px] font-black text-indigo-300">ブリーダー経験値</span><span className="font-mono font-black text-white text-sm">+{skipResult.breederXpGain.toLocaleString()}</span></div>
            <LevelGrowthBar levelBefore={skipResult.breederLevelBefore} levelAfter={skipResult.breederLevelAfter}/>
            {skipResult.breederLevelAfter.level>skipResult.breederLevelBefore.level&&(<div className="text-[8px] text-amber-300 font-black mt-1 flex items-center gap-1"><Sparkles size={9}/>ブリーダーP +{skipResult.breederLevelAfter.level-skipResult.breederLevelBefore.level}</div>)}
          </div>
          {skipResult.heroBondGain?(
            <div className="bg-black/40 rounded-2xl border border-pink-500/30 p-3">
              <div className="flex items-center justify-between mb-1"><span className="text-[11px] font-black text-pink-300 flex items-center gap-1 truncate"><Heart size={13}/>絆レベル：{skipResult.heroBondGain.name}</span><span className="font-mono font-black text-white text-sm shrink-0">+{skipResult.heroBondGain.xpGain.toLocaleString()}</span></div>
              <LevelGrowthBar levelBefore={skipResult.heroBondGain.levelBefore} levelAfter={skipResult.heroBondGain.levelAfter}/>
              {skipResult.heroBondGain.levelAfter.level>skipResult.heroBondGain.levelBefore.level&&(<div className="text-[8px] text-amber-300 font-black mt-1 flex items-center gap-1"><Sparkles size={9}/>強化ポイント +{skipResult.heroBondGain.levelAfter.level-skipResult.heroBondGain.levelBefore.level}</div>)}
            </div>
          ):(
            <div className="bg-black/30 rounded-2xl border border-white/10 p-3 text-[10px] text-slate-400 font-bold leading-relaxed">{skipResult.heroIsMasu?'勇者モンの絆経験値は入りませんでした。スキップではマスモン登録はできません。':'勇者モンがマスモンではないため、絆経験値は入りませんでした。スキップではマスモン登録はできません。'}</div>
          )}
          {skipResult.allyBondGains.map(a=>(
            <div key={a.masuId} className="bg-black/40 rounded-2xl border border-pink-500/20 p-3">
              <div className="flex items-center justify-between mb-1"><span className="text-[10px] font-black text-pink-200 truncate">供モン：{a.name}</span><span className="font-mono font-black text-white text-xs shrink-0">+{a.xpGain.toLocaleString()}</span></div>
              <LevelGrowthBar levelBefore={a.levelBefore} levelAfter={a.levelAfter}/>
            </div>
          ))}
          <div className="text-[9px] text-slate-500 font-bold text-center px-2 leading-relaxed">スコア・ランキング・クリア回数には記録されません</div>
        </div>
      </div>
      <button onClick={onClose} data-mh-back className="w-full max-w-sm mx-auto shrink-0 mt-2 min-h-[52px] rounded-2xl bg-teal-600 text-white font-black text-sm uppercase shadow-lg active:scale-[.98]">クイックモードへ戻る</button>
    </div>
  
  );
}

// ==== プロモードの「勇者モン」「供モン」えらび用の一覧(グリッド + 下の詳細パネル) ====
// モンスターが増えて縦1列のカードでは探しにくくなったため、顔アイコンのグリッドで並べ、
// タップした子の詳しい情報を下に固定したパネルへ出す。「前回使った子」と「お気に入り」は上にまとめる。
// 保存は新しいキー mh_pro_pick_prefs_v1 だけ(既存の保存キーは触らない)。
// 壊れている・無いときは空の既定値で読み、書き込みに失敗しても画面は動く。
const PRO_PICK_PREFS_KEY='mh_pro_pick_prefs_v1';
const PRO_PICK_RECENT_MAX=8;
function readProPickPrefs(){
  try{
    const raw=JSON.parse(window.localStorage.getItem(PRO_PICK_PREFS_KEY)||'null');
    const ids=(v)=>Array.isArray(v)?v.filter(x=>typeof x==='string'):[];
    return {recent:ids(raw&&raw.recent).slice(0,PRO_PICK_RECENT_MAX),fav:ids(raw&&raw.fav)};
  }catch(e){return {recent:[],fav:[]};}
}
function writeProPickPrefs(prefs){
  try{window.localStorage.setItem(PRO_PICK_PREFS_KEY,JSON.stringify(prefs));}catch(e){}
}
// バトルを始める編成(勇者モン → 供モンの順)を「前回使った子」として残す
function recordProRecentParty(ids){
  const list=(ids||[]).filter(x=>typeof x==='string');
  if(!list.length)return;
  const prefs=readProPickPrefs();
  writeProPickPrefs({...prefs,recent:[...list,...prefs.recent.filter(x=>!list.includes(x))].slice(0,PRO_PICK_RECENT_MAX)});
}
const PRO_PICK_ACCENT={
  indigo:{ring:'border-indigo-300 bg-indigo-900/40 ring-2 ring-indigo-400/60',check:'bg-indigo-500',button:'bg-indigo-600 text-white',head:'text-indigo-300',tab:'border-indigo-300 bg-indigo-600 text-white'},
  pink:{ring:'border-pink-300 bg-pink-900/40 ring-2 ring-pink-400/60',check:'bg-pink-500',button:'bg-pink-600 text-white',head:'text-pink-300',tab:'border-pink-300 bg-pink-600 text-white'},
};
function ProMonsterGridPicker({ list, selectedId=null, selectedIds=null, isDisabled, onSelect, onDetail, confirmLabel='決定', confirmAria, accent='indigo', instant=false, spotClassFor, header=null }){
  const ac=PRO_PICK_ACCENT[accent]||PRO_PICK_ACCENT.indigo;
  const [prefs,setPrefs]=React.useState(readProPickPrefs);
  const disabled=(m)=>!!(isDisabled&&isDisabled(m));
  // 開いた直後は、選んでいる子・前回使った子・先頭の順で1体を出しておく(下のパネルが空にならない)
  const [focusId,setFocusId]=React.useState(()=>{
    if(selectedId&&list.some(m=>m.id===selectedId))return selectedId;
    const p=readProPickPrefs();
    const first=[...p.fav,...p.recent].map(id=>list.find(m=>m.id===id)).find(m=>m&&!disabled(m))||list.find(m=>!disabled(m));
    return first?first.id:null;
  });
  const focus=list.find(m=>m.id===focusId)||null;
  // 下の詳しいパネルはたためる(2026-10-22 社長「モンスター選びの枠が狭すぎる」。たたむと名前とボタンだけになり、一覧が広がる)
  const [detailFolded,setDetailFolded]=React.useState(false);
  const toggleFav=(id)=>setPrefs(prev=>{
    const next={...prev,fav:prev.fav.includes(id)?prev.fav.filter(x=>x!==id):[...prev.fav,id]};
    writeProPickPrefs(next);
    return next;
  });
  const byId=new Map(list.map(m=>[m.id,m]));
  // 血統タブ(主血統)。血統の並びは血統カタログの順。いる子がいない血統は出さない
  const [lineageTab,setLineageTab]=React.useState('all');
  const lineageOfMon=(m)=>monsterLineageOf(m.id).main;
  const lineageTabs=[];
  {
    const seen=new Map();
    list.forEach(m=>{const l=lineageOfMon(m);if(!seen.has(l.id))seen.set(l.id,{id:l.id,name:l.name,count:0});seen.get(l.id).count+=1;});
    const order=Object.keys((typeof MONSTER_LINEAGES!=='undefined'&&MONSTER_LINEAGES)||{});
    [...seen.values()].sort((a,b)=>{const ia=order.indexOf(a.id),ib=order.indexOf(b.id);return (ia<0?999:ia)-(ib<0?999:ib);}).forEach(t=>lineageTabs.push(t));
  }
  const activeTab=lineageTabs.some(t=>t.id===lineageTab)?lineageTab:'all';
  const shownList=activeTab==='all'?list:list.filter(m=>lineageOfMon(m).id===activeTab);
  const pinnedIds=activeTab==='all'?[...new Set([...prefs.fav,...prefs.recent])].filter(id=>byId.has(id)):[];
  const tile=(m,keyPrefix)=>{
    const on=focusId===m.id;
    const chosen=selectedId===m.id||(Array.isArray(selectedIds)&&selectedIds.includes(m.id));
    const tag=prefs.fav.includes(m.id)?'★':prefs.recent.includes(m.id)?'前回':null;
    return(
      <button key={keyPrefix+m.id} disabled={disabled(m)} aria-pressed={on} aria-label={`${m.name}を見る`}
        onClick={()=>{if(instant){onSelect(m);}else{setFocusId(m.id);}}}
        className={`relative rounded-2xl border p-1.5 flex flex-col items-center gap-1 active:scale-95 transition-all disabled:opacity-25 ${on?ac.ring:'border-slate-700 bg-slate-900'}${disabled(m)?'':(spotClassFor?spotClassFor(m):'')}`}>
        {tag&&<span className={`absolute top-0.5 left-0.5 z-10 rounded-full bg-black/70 px-1 text-[7px] font-black leading-tight ${tag==='★'?'text-amber-300':'text-cyan-300'}`}>{tag}</span>}
        {chosen&&<span className={`absolute top-0.5 right-0.5 z-10 rounded-full p-0.5 ${ac.check}`}><Check size={9} className="text-white"/></span>}
        <div className="w-14 h-14 [@media(max-height:760px)]:w-12 [@media(max-height:760px)]:h-12 rounded-full overflow-hidden bg-black/30 border border-white/10 flex items-center justify-center">
          {m.imgUrl?<DyedMonsterImage artRoom={1} baseId={m.id} src={m.imgUrl} alt="" masuColors={m.colors} className="w-full h-full object-contain"/>:<span className="text-3xl">{m.emoji}</span>}
        </div>
        <div className="w-full truncate text-center text-[9px] font-black text-white leading-tight">{m.name}</div>
      </button>
    );
  };
  const apt=(m,i)=>(m.distAptitude&&m.distAptitude[i])||'C';
  return(
    <div data-pro-pick-grid className="w-full flex-1 min-h-0 flex flex-col">
      {header}
      {lineageTabs.length>1&&(
        <div data-pro-pick-tabs role="tablist" aria-label="血統" className={`shrink-0 pb-1.5 flex gap-1.5 overflow-x-auto mh-scroll${header?' [@media(max-height:640px)]:hidden':''}`}>
          {[{id:'all',name:'全て',count:list.length},...lineageTabs].map(t=>(
            <button key={t.id} role="tab" aria-selected={activeTab===t.id} onClick={()=>{setLineageTab(t.id);const inTab=t.id==='all'?list:list.filter(m=>lineageOfMon(m).id===t.id);if(!inTab.some(m=>m.id===focusId)){const first=inTab.find(m=>!disabled(m));if(first)setFocusId(first.id);}}}
              className={`shrink-0 min-h-[34px] [@media(max-height:760px)]:min-h-[30px] px-2.5 rounded-full border text-[11px] font-black active:scale-95 ${activeTab===t.id?ac.tab:'border-slate-700 bg-slate-900 text-slate-400'}`}>{t.name}<span className="ml-1 text-[9px] font-mono opacity-70">{t.count}</span></button>
          ))}
        </div>
      )}
      {/* 選んだ札の光る縁が左右の端で欠けないよう、内側に少し余白(320 で左右の列の縁が切れていた。2026-10-27 ジン) */}
      <div data-pro-pick-scroll className="flex-1 min-h-0 overflow-y-auto mh-scroll px-1">
      {pinnedIds.length>0&&(<>
        <div className={`px-1 mb-1 text-[9px] font-black ${ac.head}`}>★お気に入り・前回使ったモンスター</div>
        <div className="grid grid-cols-4 gap-1.5 mb-3">{pinnedIds.map(id=>tile(byId.get(id),'pin-'))}</div>
      </>)}
      <div className={`px-1 mb-1 text-[9px] font-black text-slate-400${header?' [@media(max-height:760px)]:hidden':''}`}>{activeTab==='all'?'全て':`${(lineageTabs.find(t=>t.id===activeTab)||{}).name}血統`}（{shownList.length}体）</div>
      <div className="grid grid-cols-4 gap-1.5 pb-3">{shownList.map(m=>tile(m,'all-'))}</div>
      </div>
      {/* 詳細パネルはスクロールの外に固定する。スクロール領域の中へ sticky で置くと、iPhoneのSafariで
          中身の一部だけ描き直されず、選んだ子と違う名前・数字が混ざって見えることがあった。
          key を子ごとに変えて、選び直すたびに作り直す */}
      <div className="shrink-0 pt-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:pt-1">
        <div key={focus?focus.id:'none'} data-pro-pick-detail className="rounded-2xl border border-white/15 bg-slate-950 p-2 [@media(orientation:landscape)_and_(max-height:520px)]:p-1.5">
          {!focus?(
            <div className="py-3 text-center text-[10px] font-black text-slate-400">モンスターをタップすると、ここに詳しい情報が出ます</div>
          ):(<>
            <div className="flex items-center gap-2">
              <div className={`w-12 h-12 shrink-0${detailFolded?' hidden':''} rounded-2xl overflow-hidden bg-black/30 border border-white/10 flex items-center justify-center${header?' [@media(max-height:640px)]:hidden':''}`}>
                {focus.imgUrl?<DyedMonsterImage artRoom={1} baseId={focus.id} src={focus.imgUrl} alt={focus.name} masuColors={focus.colors} className="w-full h-full object-contain"/>:<span className="text-4xl">{focus.emoji}</span>}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2"><b className="truncate text-[14px] text-white leading-tight">{focus.name}</b><span className="ml-auto shrink-0 text-[9px] text-slate-500 font-black">総合力 <b className="text-[12px] text-amber-300 font-mono">{formatMonsterPower(monsterPowerOf(focus))}</b></span>
                  <button type="button" data-pro-pick-fold aria-expanded={!detailFolded} aria-label={detailFolded?'詳しい情報を開く':'詳しい情報をたたむ'} onClick={()=>setDetailFolded(v=>!v)}
                    className="shrink-0 -my-1 min-h-[28px] rounded-lg border border-white/15 bg-slate-900 px-1.5 text-[9px] font-black text-slate-300 active:scale-95">{detailFolded?'▲ 開く':'▼ たたむ'}</button></div>
                {!detailFolded&&<>
                {monsterTypeProtoOn()&&<div data-pick-type-row className={`flex${header?' [@media(orientation:landscape)_and_(max-height:520px)]:hidden':''}`}><MonsterTypeBadge monId={focus.id}/></div>}
                {/* 血統と固有技は1行にまとめる(2026-10-22。一覧を広げるため) */}
                <div className={`truncate text-[9px] font-black text-slate-400 leading-tight${header?' [@media(max-height:640px)]:hidden':''}`}>{(()=>{const l=monsterLineageOf(focus.id);return l.main.id===l.sub.id?`${l.main.name}の純血`:`${l.main.name} × ${l.sub.name}`;})()}<span className="ml-1.5 text-[10px] text-amber-300"><Zap size={10} className="inline mr-0.5"/>{focus.unique.name}</span></div>
                <div className={`truncate text-[9px] text-indigo-200 font-black leading-tight${header?' [@media(max-height:640px)]:hidden':''}`}><span className="text-indigo-400">勇者特性 </span>{focus.trait||'特性なし'}</div>
                </>}
              </div>
            </div>
            {/* ステータス4つと間合い4つは1行に並べる(2026-10-22。前は2行) */}
            {!detailFolded&&<div data-pro-pick-stats className={`mt-1 grid grid-cols-8 gap-0.5 text-center font-mono${header?' [@media(max-height:640px)]:hidden':''}`}>
              {[['ライフ',focus.baseHp,'text-pink-300'],['ちから',focus.baseAtk,'text-red-300'],['丈夫さ',focus.baseDef,'text-emerald-300'],['ガッツ',focus.baseGuts,'text-amber-300']].map(([label,value,tint])=>(
                <div key={label} className="min-w-0 rounded-md bg-white/5 py-0.5"><div className="text-[7px] text-slate-500 font-black leading-tight whitespace-nowrap">{label}</div><div className={`text-[11px] font-black leading-tight ${tint}`}>{value}</div></div>
              ))}
              {RANGE_LABELS.map((label,i)=>(
                <div key={label} className="min-w-0 rounded-md bg-white/5 py-0.5"><div className="text-[7px] text-slate-500 font-black leading-tight whitespace-nowrap">{label}</div><div className={`text-[11px] font-black leading-tight rounded ${DIST_APTITUDE_COLOR[apt(focus,i)]}`}>{apt(focus,i)}</div></div>
              ))}
            </div>}
            <div className="mt-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:mt-1 flex gap-1.5">
              <button onClick={()=>toggleFav(focus.id)} aria-pressed={prefs.fav.includes(focus.id)} aria-label={prefs.fav.includes(focus.id)?'お気に入りを外す':'お気に入りに入れる'} className={`shrink-0 w-11 min-h-[40px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[32px] rounded-xl border text-lg font-black active:scale-95 ${prefs.fav.includes(focus.id)?'border-amber-400/60 bg-amber-900/40 text-amber-300':'border-slate-700 bg-slate-900 text-slate-500'}`}>★</button>
              <button onClick={()=>onDetail&&onDetail(focus)} className="shrink-0 px-3 min-h-[40px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[32px] rounded-xl border border-indigo-400/30 bg-indigo-950/60 text-[11px] font-black text-indigo-200 active:scale-95">詳しく</button>
              <button disabled={disabled(focus)} onClick={()=>onSelect(focus)} aria-label={confirmAria?confirmAria(focus):undefined} className={`flex-1 min-h-[40px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[32px] rounded-xl text-[13px] font-black active:scale-[.98] disabled:opacity-30 ${ac.button}`}>{typeof confirmLabel==='function'?confirmLabel(focus):confirmLabel}</button>
            </div>
          </>)}
        </div>
      </div>
    </div>
  );
}

// プロモードの編成(2026-10-19 社長「プロモードはタクティクスやクラシックもこの仕様のほうが見やすいね」)。ジャックの編成と同じ考え方:
//   ① 上に固定した枠(勇者モン+候補5体ぶん)へ、好きな枠に好きな順で入れる(下の一覧だけが流れる)
//   ② 入れた子の中から勇者モンを1体えらぶ → 今までどおり距離の配置(PICK_SLOT)→ 候補の確認(PICK_PRO_ALLIES)へ
//   候補がWAVEごとに合流する決まり・記録・保存の形は変えない(勇者モンと候補を決める順番と見た目だけ)
function ProPartyPicker({ list, need, initialIds=[], isDisabled, onDone, onDetail }){
  const ids0=()=>{const pick=[...new Set(initialIds)].filter(id=>list.some(m=>m.id===id)).slice(0,need);return Array.from({length:need},(_,i)=>pick[i]||null);};
  const [ids,setIds]=React.useState(ids0);
  const [active,setActive]=React.useState(()=>{const i=ids0().findIndex(x=>!x);return i<0?null:i;});
  const [step,setStep]=React.useState('members');
  const [heroId,setHeroId]=React.useState(()=>(initialIds[0]&&ids0().includes(initialIds[0])?initialIds[0]:null));
  const byId=new Map(list.map(m=>[m.id,m]));
  const filled=ids.filter(Boolean).length;
  const full=filled===need;
  const nextEmpty=(arr,from)=>{for(let n=1;n<=arr.length;n++){const i=(from+n)%arr.length;if(!arr[i])return i;}return null;};
  const removeAt=(i)=>{const next=[...ids];if(next[i]===heroId)setHeroId(null);next[i]=null;setIds(next);setActive(i);};
  const put=(m)=>{
    const at=ids.indexOf(m.id);
    if(at>=0){removeAt(at);return;}
    const i=Number.isInteger(active)&&!ids[active]?active:nextEmpty(ids,ids.length-1);
    if(i==null)return;
    const next=[...ids];next[i]=m.id;setIds(next);setActive(nextEmpty(next,i));
  };
  const hero=heroId&&ids.includes(heroId)?byId.get(heroId):null;
  const slot=(id,i)=>{
    const m=id?byId.get(id):null;
    const on=step==='members'&&!m&&active===i;
    const isHero=step==='hero'&&m&&m.id===heroId;
    return(
      <button key={i} type="button" data-pro-party-slot={i} data-pro-party-active={on?'true':undefined} data-pro-party-hero={isHero?'true':undefined}
        disabled={step==='hero'&&!m}
        onClick={()=>{if(step==='hero'){if(m)setHeroId(m.id);return;}if(m)removeAt(i);else setActive(i);}}
        aria-label={step==='hero'?(m?`${m.name}を勇者モンにする`:'空き'):(m?`${m.name}を枠から外す`:`${i+1}番目の枠に入れるモンスターを選ぶ`)}
        className={`relative flex min-w-0 flex-col items-center rounded-xl border-2 px-0.5 pb-1 pt-0.5 text-center active:scale-95 ${on?'border-indigo-300 bg-indigo-900/40 shadow-[0_0_10px_rgba(165,180,252,.55)]':isHero?'border-amber-300 bg-amber-900/50 shadow-[0_0_10px_rgba(252,211,77,.55)]':m?'border-pink-300/50 bg-slate-900/80':'border-dashed border-white/20 bg-slate-900/40'}`}>
        <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-black/30 [@media(max-height:760px)]:h-8 [@media(max-height:760px)]:w-8 [@media(max-height:640px)]:h-7 [@media(max-height:640px)]:w-7">
          {m?(m.imgUrl?<DyedMonsterImage artRoom={1} baseId={m.id} src={m.imgUrl} alt="" masuColors={m.colors} className="h-full w-full object-contain"/>:<span className="text-xl">{m.emoji}</span>):<span className={`text-[15px] font-black ${on?'text-indigo-100':'text-slate-600'}`}>+</span>}
        </span>
        {/* 「…」で切らず、枠の幅に合わせて字を縮めて1行に収める(320 で「ここに…」「オボロゲ…」と切れていた。2026-10-27 ジン) */}
        {(()=>{const label=m?m.name:(on?'ここに入る':'空き');return <span className="mt-0.5 w-full whitespace-nowrap overflow-hidden font-black leading-tight text-white [container-type:inline-size]"><span className="block" style={{fontSize:`min(9px, calc(100cqw / ${[...label].length+0.3}))`}}>{label}</span></span>;})()}
        {/* タイプは枠が狭いので絵文字だけ(メイン・サブ)。名前は下の詳しい情報に出る */}
        {m&&monsterTypeProtoOn()&&(()=>{const t=monsterTypeOf(m.id);const icons=[t.main,t.sub].filter(k=>k&&MONSTER_TYPES[k]).map(k=>MONSTER_TYPES[k]);return <span data-pro-party-type={t.main} title={icons.map(d=>d.label).join('・')} className="text-[9px] leading-[11px] [@media(max-height:640px)]:hidden">{icons.map(d=>d.icon).join('')}<span className="sr-only">{icons.map(d=>d.label).join('・')}</span></span>;})()}
        {m&&step==='members'&&<span aria-hidden="true" className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-700 text-[9px] font-black leading-none text-slate-100">×</span>}
        {isHero&&<span aria-hidden="true" className="absolute -top-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200 bg-amber-500 px-1 text-[8px] font-black leading-[12px] text-black">👑勇者</span>}
      </button>
    );
  };
  const guide=step==='hero'?(hero?`${hero.name}が勇者モンです。ほかのモンスターを押すと替えられます`:'勇者モンにするモンスターを、上の枠から1体選んでください')
    :full?'そろいました。枠を押すとそのモンスターを外せます。勇者モンは次で選びます'
    :`下のモンスターを「枠に入れる」(順は自由・あと${need-filled}体)`;
  const top=(
    <section data-pro-party className="mb-2 shrink-0 rounded-2xl border border-indigo-300/30 bg-black/30 p-2 [@media(max-height:640px)]:mb-1 [@media(max-height:640px)]:py-1.5">
      <div className="mb-1 flex items-baseline justify-between gap-1 text-[11px] font-black text-indigo-200 [@media(orientation:landscape)_and_(max-height:520px)]:mb-0 [@media(orientation:landscape)_and_(max-height:520px)]:text-[10px]"><span>{step==='hero'?'② 勇者モンを選ぶ':'① 編成するモンスターを選ぶ'}</span><span className="text-[9px] text-slate-400">{filled} / {need}</span></div>
      <div className={`grid gap-1 ${need>4?'grid-cols-6':'grid-cols-4'} pt-1`}>{ids.map(slot)}</div>
      <div data-pro-party-guide title={guide} className="mt-1 rounded-lg bg-indigo-950/40 px-2 py-1 text-[10px] font-bold text-indigo-100 [@media(max-height:640px)]:hidden">{guide}</div>
    </section>
  );
  if(step==='hero') return(
    <div data-pro-party-step="hero" className="w-full flex-1 min-h-0 flex flex-col">
      {top}
      <div className="flex-1 min-h-0 overflow-y-auto mh-scroll">
        <div className="rounded-2xl border border-amber-300/30 bg-black/30 p-3 text-[10px] leading-relaxed text-slate-200">
          <div className="mb-1 text-[11px] font-black text-amber-200">👑 勇者モンとは</div>
          <div>戦いの主役になる1体です。最初のWAVEから盤面に立ち、置いた距離から戦いが始まります。ほかのモンスターは供モンの候補になり、これまでどおりWAVEごとに1体ずつ合流します。</div>
        </div>
      </div>
      <div className="shrink-0 flex gap-2 pt-2">
        <button type="button" data-pro-party-back onClick={()=>setStep('members')} className="min-h-[48px] shrink-0 rounded-2xl border-2 border-white/15 bg-slate-800 px-3 text-[12px] font-black text-slate-100 active:scale-95">← 選び直す</button>
        <button type="button" data-pro-party-done disabled={!hero} onClick={()=>onDone(hero,ids.filter(id=>id&&id!==hero.id).map(id=>byId.get(id)))}
          className="min-h-[48px] flex-1 rounded-2xl bg-indigo-600 px-3 text-[13px] font-black text-white active:scale-95 disabled:bg-slate-800 disabled:text-slate-500" style={JA_LABEL_STYLE}>{jaWrap(hero?'次へ(距離を選ぶ)':'勇者モンを選んでください')}</button>
      </div>
    </div>
  );
  return(
    <div data-pro-party-step="members" className="w-full flex-1 min-h-0 flex flex-col">
      <ProMonsterGridPicker list={list} selectedIds={ids.filter(Boolean)} accent="indigo" isDisabled={isDisabled} header={top}
        confirmLabel={m=>ids.includes(m.id)?'枠から外す':full?'枠がいっぱいです':'枠に入れる'}
        confirmAria={m=>ids.includes(m.id)?`${m.name}を枠から外す`:`${m.name}を枠に入れる`}
        onSelect={m=>{if(!ids.includes(m.id)&&full)return;put(m);}} onDetail={onDetail}/>
      <button type="button" data-pro-party-next disabled={!full} onClick={()=>setStep('hero')}
        className="mt-1.5 [@media(orientation:landscape)_and_(max-height:520px)]:mt-1 shrink-0 min-h-[44px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[34px] w-full rounded-2xl bg-indigo-600 px-3 text-[13px] font-black text-white active:scale-95 disabled:bg-slate-800 disabled:text-slate-500">{full?'次へ(勇者モンを選ぶ)':`あと${need-filled}体選んでください`}</button>
    </div>
  );
}

function PickHeroAllyScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, advanceRunStage, allyCardIndex, allyCarouselRef,
  allyJoinPreview, atk, battleTutorial, battleTutorialSpotClass, currentPickingMon,
  debugHeroMonsterList, def, difficulty, distTotalBonus, extremeDifficulty, extremeRunRef,
  getMasuMon, getUnlockedBaseMonsterList, heroPickTab, maxGuts, maxHp, monSelection, onBack,
  phasePlan, pickMode, proHeroPreset, renderMonsterCardBody, renderMonsterDetailModal, renderProMonsterRow,
  runMode, scenarioPicksHero, setAllyCardIndex, setCurrentPickingMon, setHeroPickTab,
  setProHeroPreset, setupMon, slots, spendAptPoint, spendStatPoint, tacticsUnits, wave, waveResult,
  proAllyPool=[], setProAllyPool=null,
}) {
  // 隊列の小さな顔。空いている間合いは点線の丸にして「誰もいない」ことを見せる
  const partyFace=(mon,className='')=>!mon
    ?<span aria-hidden="true" className={`block h-4 w-4 shrink-0 rounded-full border border-dashed border-slate-600 ${className}`}/>
    :<span aria-hidden="true" className={`flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-black/40 ${className}`}>
      {mon.imgUrl?<DyedMonsterImage artRoom={1} baseId={mon.id} src={mon.imgUrl} alt="" masuColors={mon.colors} className="h-full w-full object-contain"/>:<span className="text-[10px] leading-none">{mon.emoji}</span>}
    </span>;
  return (

    // 供モン合流は強化フェーズの1枚なので、タクティクス新盤面と同じ飾り(mh-ph-*)を着せる。勇者モン選びは今までどおり
    <div data-pick-screen={pickMode} data-pick-hero-wide={pickMode==='hero'&&!isProMode(runMode)?'':undefined} style={pickMode==='ally'?{position:"absolute",inset:0,zIndex:30000,'--ph':'129,140,248'}:{position:"absolute",inset:0,backgroundColor:"#020617",zIndex:30000}} className={`absolute inset-0 p-4 pt-6 flex flex-col justify-start overflow-hidden${pickMode==='ally'?' mh-phase mh-ph-bg':''}`}>
      {/* 横の背の低い画面(844×390 など)の勇者モン選び(クラシック)は、縦の枠(幅390px)のまま真ん中に置かれ、左右が真っ黒で札が1段しか見えなかった。
          バトル画面(71 の BATTLE_LANDSCAPE_CSS)と同じく、その大きさだけ縦の枠を外して画面の幅いっぱいに札を5列で並べる(AT-2611E-118) */}
      {pickMode==='hero'&&!isProMode(runMode)&&<style>{'@media (orientation: landscape) and (max-height: 520px) { #root > div[data-mh-portrait-layout="true"]:has([data-pick-hero-wide]) { max-width: none !important; } }'}</style>}
      {/* 戻るボタン。勇者モン選択はバトルを始める前なので、来た場所(難易度の画面)へ戻す。
          供モン選択はバトルの途中なので、これまでどおりHOMEへ戻る(挑戦をやめる)扱いにする */}
      {/* 戻るボタンは ScreenHead と同じ枠つきの形にそろえる(2026-10-05。この画面だけ枠の無い矢印だった) */}
      <div data-pick-head className={`mb-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1 flex items-center px-2 shrink-0 ${pickMode==='hero'?'gap-2 text-left':'text-center justify-between'}`}><button type="button" aria-label="戻る" disabled={!!battleTutorial} onClick={onBack} className="mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90 disabled:opacity-25"><ArrowLeft size={20}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button><div className="min-w-0"><h2 className={pickMode==='ally'?'text-xl font-black italic uppercase tracking-widest mh-ph-title':'whitespace-nowrap text-[20px] font-black leading-tight text-indigo-100'}>{pickMode==='hero'?'勇者モンを選ぶ':'供モンを選ぶ'}</h2>
        {/* 呼び名の説明を1行(2026-10-09 G7。呼び名は変えず、何のことかを足す) */}
        <p data-pick-term-note className={`mt-0.5 text-[10px] font-bold leading-snug text-slate-400${pickMode==='hero'&&isProMode(runMode)&&!battleTutorial?' [@media(max-height:760px)]:hidden':''}${pickMode==='hero'||pickMode==='ally'?' [@media(orientation:landscape)_and_(max-height:520px)]:hidden':''}`}>{helpWrap(pickMode==='hero'?'勇者モン＝主役。勇者特性が効く':'供モン＝勇者モンと一緒に戦う仲間')}</p></div>{/* 勇者モン選びの題は戻るのすぐ右・1行(320 幅で「勇者モンを/選ぶ」と折れていた。2026-12-06 束4)。供モン合流は真ん中のまま */}{pickMode!=='hero'&&<div className="w-[76px]"></div>}</div>
      {/* 供モン合流はバトルの途中に挟まる場面なので、どのWAVEを抜けたごほうびなのかを見出しの下に出す */}
      {pickMode==='ally'&&<div className="-mt-1 mb-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1 flex shrink-0 flex-col items-center gap-1.5">
        <span className="mh-ph-plate">{waveResult?.wave>0?`WAVE ${waveResult.wave} CLEAR ・ `:''}新しい仲間が合流</span>
        {/* このあと何枚の画面を通ってバトルへ戻るのか。横向きの背の低い画面は畳み、札が「くわしく見る」まで見えるようにする(2026-10-27) */}
        {phasePlan&&<div className="[@media(orientation:landscape)_and_(max-height:520px)]:hidden"><PhaseSteps plan={phasePlan} current="ally" nextWave={wave>0?wave+1:null}/></div>}
      </div>}
      {/* 勇者モンは編成に入れていないベースモンからも選べる(マスモン登録のためだけに編成を入れ替えなくてよい) */}
      {/* プロモードの編成(枠を上に固定)は、一覧の場所を空けるため吹き出しを出さない(「主役になる子を選びましょ」は6体を選ぶ流れと合わない)。案内は枠の下の1行が持つ */}
      {/* 横向きの背の低い画面(844×390 など)の勇者モンえらびは、吹き出し・説明の行を畳み、タブを低くし、札を3列にする。
          見出しと吹き出しとタブで上の 210px を使い、札が1段の上半分しか見えなかった(2026-10-27 ジン)。チュートリアル中は畳まない */}
      {!(pickMode==='hero'&&isProMode(runMode)&&!battleTutorial)&&<div className={`shrink-0 w-full max-w-md mx-auto mb-2${pickMode==='ally'?' mh-phase-tall':''}${pickMode==='hero'&&!battleTutorial?' [@media(orientation:landscape)_and_(max-height:520px)]:hidden':''}`}><AssistantBubble key={pickMode} scene={pickMode==='hero'?'pickHero':'pickAlly'} compact/></div>}
      {/* 供モン合流は「いま何がどれだけ増えるか」を選ぶ場面なので、トレーニング画面と同じ形で
          基準になる現在値をここに固定表示する。各カードは自分の変動しか出さないため、
          ここが無いと「合流後の値」だけを見て比べることになり、どれが得か分からなかった */}
      {pickMode==='ally'&&(
        <div className="mh-phase-tall mh-ph-panel shrink-0 w-full max-w-md mx-auto mb-2 px-2 py-1.5" data-join-status>
          {(()=>{
            const joinRule=specialRuleDifficultyForRun(runMode,difficulty,extremeRunRef.current,extremeDifficulty);
            if(extremeRuleNumber(joinRule,'allyJoinPenaltyRate')==null)return null;
            const totalTurns=waveResult?.totalTurnCount||0;
            const multiplier=ultimateAllyJoinMultiplier(totalTurns,joinRule);
            const floorValue=extremeRuleNumber(joinRule,'minimumAllyJoinBonus');
            return <div data-ultimate-join-status={joinRule} className="mb-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-[9px] font-black text-purple-100 flex flex-wrap justify-between gap-x-2"><span className="text-amber-300">{joinRule}補正</span><span>累計{totalTurns}T</span><span>加入ボーナス {precisePercent(multiplier)}（-{precisePercent(1-multiplier)}）{floorValue!=null?`／最低${specialRulePercent(floorValue)}`:''}</span></div>;
          })()}
          {(()=>{const rule=specialRuleDifficultyForRun(runMode,difficulty,extremeRunRef.current,extremeDifficulty);if(rule===NIGHTMARE_SETTING.id)return <div data-nightmare-join-status className="mb-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-[9px] font-black text-purple-100"><span className="text-amber-300">NIGHTMARE補正</span>　間合い適性：＋{specialRulePercent(extremeSpecialRule(rule,'positiveModifier'))} / －{specialRulePercent(extremeSpecialRule(rule,'negativeModifier'))}</div>;if(rule===CHAOS_SETTING.id)return <div data-chaos-join-status className="mb-1 rounded-lg border border-fuchsia-400/30 bg-purple-950/70 px-2 py-1 text-[9px] font-black text-purple-100"><span className="text-amber-300">CHAOS補正</span>　加入ボーナス {specialRulePercent(extremeSpecialRule(rule,'allyJoinBonus'))}</div>;return null;})()}
          {/* ★タクティクスはステータスを1体ずつ持つ(設計 4.4)。合計と平均が混ざった4つを
              並べても読み取れないので、**立っている子ごと**に出す
              (2026-09-21 ユーザー指示)。バトル画面の盤面と同じ並び(零・近・中・遠) */}
          {Array.isArray(tacticsUnits)?(<>
            <div className="mh-ph-panel-label text-[8px] font-black text-left mb-1">いまの盤面（1体ずつ）</div>
            <div data-tactics-board-status className="grid grid-cols-4 gap-1">
              {RANGE_LABELS.map((label,idx)=>{
                const mon=slots[idx];
                const unit=tacticsUnits[idx];
                const apt=distTotalBonus(idx);
                return (
                  <div key={label} data-tactics-board-slot={idx} className={`rounded-lg px-1 py-1 text-center ${mon&&unit?'mh-ph-cell':'bg-black/20'}`}>
                    <span className="block text-[8px] font-black text-slate-500 leading-none">{label}</span>
                    {mon&&unit?(<>
                      {partyFace(mon,'mx-auto my-0.5')}
                      <span className="block truncate text-[8px] font-black text-white leading-tight">{mon.masuName||mon.name}</span>
                      <span className="block text-[10px] font-black font-mono leading-tight text-pink-300">{unit.hp}<span className="text-slate-500">/{unit.maxHp}</span></span>
                      <span className="block text-[9px] font-black font-mono leading-tight text-red-300">力 {unit.atk}</span>
                      <span className="block text-[9px] font-black font-mono leading-tight text-emerald-300">防 {unit.def}</span>
                      <span className="block text-[9px] font-black font-mono leading-tight text-amber-300">G {unit.guts}<span className="text-slate-500">/{unit.maxGuts}</span></span>
                      <span className={`block text-[9px] font-black font-mono leading-tight ${apt>0?'text-cyan-300':apt<0?'text-red-300':'text-slate-500'}`}>{formatAptPct(apt)}</span>
                    </>):(
                      /* ★空いている間合いを 0% と出すと「適性が0なのか、誰もいないのか」が
                         見分けられない(2026-09-21 ユーザー指示) */
                      <span className="block py-2 text-[9px] font-black leading-tight text-slate-600">空き</span>
                    )}
                  </div>
                );
              })}
            </div>
          </>):(<>
          <div className="mh-ph-panel-label text-[8px] font-black text-left mb-1">現在のステータス</div>
          <div className="grid grid-cols-4 gap-1">
            {[['ライフ',maxHp,'text-pink-300'],['ちから',atk,'text-red-300'],['丈夫さ',def,'text-emerald-300'],['ガッツ',maxGuts,'text-amber-300']].map(([label,value,tint])=>(
              <div key={label} className="mh-ph-cell rounded-lg px-1 py-1 text-center">
                <span className="block text-[8px] font-black text-slate-500 leading-none">{label}</span>
                <span className={`block text-[13px] font-black font-mono leading-tight ${tint}`}>{value}</span>
              </div>
            ))}
          </div>
          <div className="mh-ph-panel-label text-[8px] font-black text-left mt-1.5 mb-1">間合い適性（距離補正）<span className="text-slate-600">・いまの隊列</span></div>
          <div className="grid grid-cols-4 gap-1">
            {RANGE_LABELS.map((label,idx)=>{const cur=distTotalBonus(idx); return (
              <div key={label} className="mh-ph-cell rounded-lg px-1 py-1 text-center">
                {/* だれがどの間合いに立っているかを顔で出す。合流した子は空いている間合いへ入る */}
                <span className="flex items-center justify-center gap-1">{partyFace(slots[idx])}<span className="text-[8px] font-black text-slate-500 leading-none">{label}</span></span>
                <span className={`block text-[12px] font-black font-mono leading-tight ${cur>0?'text-cyan-300':cur<0?'text-red-300':'text-slate-400'}`}>{formatAptPct(cur)}</span>
              </div>
            );})}
          </div>
          </>)}
        </div>
      )}
      {/* 一新の横向きだけ: いま立っているモンスターを左に大きく見せる(42-refresh-run.jsx) */}
      {pickMode==='ally'&&typeof homeRefreshOn==='function'&&homeRefreshOn()&&<RefreshRunParty slots={slots}/>}
      {pickMode==='hero'&&(
        <div className={`shrink-0 w-full max-w-md mx-auto mb-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1${!isProMode(runMode)?' [@media(orientation:landscape)_and_(max-height:520px)]:max-w-2xl':''}`}>
          {/* プロモードはベースモンだけなので、編成との切替は出さない */}
          {/* 編成 / ベースモンは共通のタブ(44px・単色。2026-12-06 束4 r1206-007: 光る影と太いふちをやめた) */}
          {!isProMode(runMode)&&<ScreenTabs className="!mb-0" value={heroPickTab}
            items={[{id:'roster',label:'編成'},{id:'base',label:'ベースモン'}]}
            onChange={(key)=>{setHeroPickTab(key); setCurrentPickingMon(null);}}/>}
          {/* 説明は1行・10px。「編成」のタブで「編成から選びます」と言い直していた行はやめた(2026-12-06 束4) */}
          {(isProMode(runMode)||heroPickTab==='base')&&<div data-pick-hero-note className={`text-[10px] text-slate-400 font-bold mt-1 px-1 text-center${isProMode(runMode)&&!battleTutorial?' [@media(max-height:760px)]:hidden':''}${battleTutorial?'':' [@media(orientation:landscape)_and_(max-height:520px)]:hidden'}`} style={JA_LABEL_STYLE}>{jaWrap(isProMode(runMode)?'プロモードはベースモンだけ(育てたマスモンは連れていけません)':'編成に入れていなくても、終わればマスモン登録できます')}</div>}
        </div>
      )}
      {/* あふれる可能性のあるスクロール領域へ justify-center を付けると、あふれたぶんが
          上下へはみ出し、スクロールで追える下側と違って上側は永久に届かなくなる。
          内側を m-auto で寄せておけば、余っているときだけ中央、あふれたら先頭からたどれる */}
      <div className={`flex-1 ${pickMode==='hero'&&isProMode(runMode)?'overflow-hidden':'overflow-y-auto mh-scroll'} w-full max-w-md mx-auto pb-4 min-h-0 flex flex-col${pickMode==='hero'&&!isProMode(runMode)?' [@media(orientation:landscape)_and_(max-height:520px)]:max-w-4xl':''}`}>
       <div className={`w-full${pickMode==='ally'?' m-auto':''}${pickMode==='hero'&&isProMode(runMode)?' flex-1 min-h-0 flex flex-col':''}`}>
        {pickMode==='ally'&&!isProMode(runMode)&&<div className="mb-1.5 flex items-center justify-between px-1 text-[9px] font-black text-[#c9ae6a]">
          <span>合流できる候補 {(monSelection||[]).filter(m=>m&&!slots.some(x=>x&&x.id===m.id)).length}体</span><span>カードを押すと詳細</span>
        </div>}
        {/* バトルチュートリアル中は一覧の外枠ではなくカード1枚ずつを光らせる。
            外枠だと画面からはみ出して「どこを押すのか」が分からなかった */}
        {/* プロの供モン合流だけ、バトルモード選択と同じ横スライドで1体ずつ見せる。
            3体しか出ないので、2列に並べるより1体ずつ大きく見比べられるほうが選びやすい */}
        {(()=>{const allyCarousel=pickMode==='ally'&&isProMode(runMode);
          // 念のため、すでに編成にいる子は一覧にも出さない(勇者モンがもう一度出ないようにする)
          const inParty=slots.filter(x=>x).map(x=>x.id);
          const savedRawList=pickMode==='hero'&&(heroPickTab==='base'||isProMode(runMode))?getUnlockedBaseMonsterList():monSelection;
          const rawList=pickMode==='hero'?debugHeroMonsterList(savedRawList):savedRawList;
          const list=(pickMode==='ally'?rawList.filter(m=>m&&!inParty.includes(m.id)):rawList)||[];
          const stepAlly=(delta)=>{const root=allyCarouselRef.current;if(!root)return;const next=Math.max(0,Math.min(list.length-1,allyCardIndex+delta));setAllyCardIndex(next);centerCarouselChild(root,next,'smooth');};
          // プロモードの勇者モン選びは、顔アイコンのグリッド + 下の詳細パネル(ProMonsterGridPicker)
          // チュートリアルは今までの1体えらび(指の案内がこの形に合わせてある)。ふだんは編成の枠を上に固定した ProPartyPicker
          if(pickMode==='hero'&&isProMode(runMode)&&!battleTutorial&&typeof setProAllyPool==='function') return (
            <ProPartyPicker list={list} need={1+Math.min(PRO_ALLY_POOL_SIZE,Math.max(0,list.length-1))}
              initialIds={proHeroPreset?.heroBaseId?[proHeroPreset.heroBaseId,...(proAllyPool||[]).map(m=>m&&m.id)]
                :currentPickingMon&&(proAllyPool||[]).length?[currentPickingMon.id,...proAllyPool.map(m=>m&&m.id)]   // 配置画面から「選び直す」で戻ったとき
                :readProPickPrefs().recent}
              isDisabled={m=>!scenarioPicksHero(m.id)}
              onDone={(hero,allies)=>{setProAllyPool(allies.filter(Boolean));setProHeroPreset(null);setCurrentPickingMon(hero);advanceRunStage('PICK_SLOT');}}
              onDetail={m=>setCurrentPickingMon(m)}/>
          );
          if(pickMode==='hero'&&isProMode(runMode)) return (
            <ProMonsterGridPicker list={list} selectedId={proHeroPreset?.heroBaseId||null} accent="indigo"
              instant={!!battleTutorial} isDisabled={m=>!scenarioPicksHero(m.id)} spotClassFor={m=>battleTutorialSpotClass('monCards')}
              confirmLabel="このモンスターで挑む" confirmAria={m=>`${m.name}を勇者モンに選ぶ`}
              onSelect={m=>{setProHeroPreset(null);setCurrentPickingMon(m);advanceRunStage('PICK_SLOT');}}
              onDetail={m=>setCurrentPickingMon(m)}/>
          );
          return (<>
        {allyCarousel&&<div className="text-center text-[8px] tracking-[.18em] text-slate-400 font-black shrink-0 mb-1">左右にスワイプして供モンを選ぶ</div>}
        {allyCarousel&&<div className="relative h-0">
          <button aria-label="前の供モン" disabled={allyCardIndex===0} onClick={()=>stepAlly(-1)} className="absolute left-0 top-[70px] z-20 w-9 h-12 rounded-r-xl bg-black/70 disabled:opacity-20"><ChevronLeft/></button>
          <button aria-label="次の供モン" disabled={allyCardIndex>=list.length-1} onClick={()=>stepAlly(1)} className="absolute right-0 top-[70px] z-20 w-9 h-12 rounded-l-xl bg-black/70 disabled:opacity-20"><ChevronRight/></button>
        </div>}
        <div ref={allyCarousel?allyCarouselRef:null} onScroll={allyCarousel?(e=>{const root=e.currentTarget,c=root.scrollLeft+root.clientWidth/2;let best=0,d=Infinity;[...root.children].forEach((card,i)=>{const n=Math.abs(card.offsetLeft+card.offsetWidth/2-c);if(n<d){d=n;best=i;}});if(best!==allyCardIndex)setAllyCardIndex(best);}):undefined}
             className={allyCarousel?'flex items-start gap-2.5 overflow-x-auto overflow-y-hidden snap-x snap-mandatory overscroll-x-contain py-1 mh-scroll':`grid grid-cols-2 gap-2.5${pickMode==='hero'?' [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-[repeat(auto-fill,minmax(140px,1fr))] [@media(orientation:landscape)_and_(max-height:520px)]:gap-2':''}`}
             style={allyCarousel?{paddingLeft:'18%',paddingRight:'18%',touchAction:'pan-x pinch-zoom'}:pickMode==='hero'&&isProMode(runMode)?{display:'flex',flexDirection:'column'}:undefined}>
        {list.map((m,cardIndex)=>{const isSel=currentPickingMon?.id===m.id;const focused=allyCarousel&&cardIndex===allyCardIndex;
          // カードはM/B管理の一覧とまったく同じ共通実装(renderMonsterCardBody)を通す。
          // 以前はこの画面だけ独自に組んでいたため、絆レベルも総合力も限界突破の★も出ず、
          // 同じマスモンが画面によって違う見た目になっていた。
          // この画面だけの情報(固有技名・ステータス・詳細への案内)はextraで足す。
          const pickMasu=m.masuId?getMasuMon(m.masuId):null;
          const pickBase=m.debugOnly?m:(ALL_PLAYER_MONSTERS[m.id]||m);
          // 供モンの候補は順に出てくる(--i が並び順)。勇者モン選びは一覧が長いので動かさない
          const enterStyle=pickMode==='ally'?{'--i':cardIndex}:null;
          return(<button key={m.id} disabled={pickMode==='hero'&&!scenarioPicksHero(m.id)} onClick={()=>setCurrentPickingMon(m)} style={allyCarousel?{...MONSTER_CARD_STYLE,...enterStyle,flex:'0 0 64%'}:{...MONSTER_CARD_STYLE,...enterStyle}} data-ph-kind={pickMode==='ally'?'ally':undefined} data-ph-on={pickMode==='ally'&&isSel?'':undefined} data-pick-hero-card={pickMode==='hero'?m.id:undefined} className={`${MONSTER_CARD_CLASS}${pickMode==='ally'?' mh-phase-enter mh-ph-frame':' relative overflow-hidden shadow-[0_3px_0_#0c1020] active:translate-y-[2px] active:shadow-[0_1px_0_#0c1020]'} bg-slate-900 transition-all disabled:opacity-25${pickMode!=='hero'||scenarioPicksHero(m.id)?battleTutorialSpotClass('monCards'):''}${allyCarousel?` snap-center shrink-0 ${focused?'scale-100 opacity-100':'scale-[.92] opacity-55'}`:''} ${isSel?'border-indigo-400 bg-indigo-900/30 ring-4 ring-indigo-500/50 scale-[1.03] shadow-[0_0_25px_rgba(99,102,241,0.6)]':'border-slate-800'}`}><i aria-hidden="true" className="mh-ph-ring"/>
          {/* 勇者モン選びは札そのものを押す(押すと詳細が開き、そこで決める)。6枚とも同じ「勇者にする ›」のボタンを並べず、
              押せることは右下の角の印と下の影で見せる(ui-rules §3-4・共通の TapCard と同じ印。2026-12-06 束4) */}
          {pickMode==='hero'&&<i aria-hidden="true" data-pick-hero-tapmark className="pointer-events-none absolute bottom-0 right-0 z-10 h-[18px] w-[18px]" style={{background:'linear-gradient(135deg,transparent 0 50%,var(--mh-gold-light,#f3d494) 50% 100%)'}}/>}
          {renderMonsterCardBody({
            masu: pickMasu, base: pickBase, mon: m,
            badge: m.debugOnly?<div className="absolute top-0 left-0 z-10 rounded-br-lg bg-fuchsia-700 px-1.5 py-0.5 text-[7px] font-black text-white">DEBUG専用</div>:isSel?<div className="absolute -top-1 -right-1 z-10 bg-indigo-500 rounded-full p-1 shadow-lg"><Check size={12} className="text-white"/></div>:null,
            extra: (<>
              {pickMode==='hero'
                ?<div className="w-full truncate px-1 text-center text-[11px] font-black leading-tight text-amber-300">{m.unique.name}</div>
                :<div className="text-amber-400 font-black flex items-center gap-1 leading-tight" style={{fontSize:'9px'}}><Zap size={9}/> {m.unique.name}</div>}
              {/* 勇者モン選択はその子自身の基礎値、供モン合流は「いまの値 → 合流後の値」。
                  合流は加算量(+50など)だけ出しても得かどうか分からないので、
                  トレーニング画面と同じく変化そのものを見せる */}
              {pickMode==='hero'?(
              <div className="grid grid-cols-2 gap-x-2 gap-y-0 w-full px-1 [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-1 [@media(orientation:landscape)_and_(max-height:520px)]:px-0 font-mono text-[10px]">
                <div className="flex justify-between gap-0.5"><span className="text-slate-500 whitespace-nowrap">ライフ</span><span className="text-pink-400 font-bold">{m.baseHp}</span></div>
                <div className="flex justify-between gap-0.5"><span className="text-slate-500 whitespace-nowrap">ちから</span><span className="text-red-400 font-bold">{m.baseAtk}</span></div>
                <div className="flex justify-between gap-0.5"><span className="text-slate-500 whitespace-nowrap">丈夫さ</span><span className="text-emerald-400 font-bold">{m.baseDef}</span></div>
                <div className="flex justify-between gap-0.5"><span className="text-slate-500 whitespace-nowrap">ガッツ</span><span className="text-amber-400 font-bold">{m.baseGuts}</span></div>
              </div>
              ):(()=>{const preview=allyJoinPreview(m); return (<>
                {/* 上の「現在のステータス」が今の値を出しているので、カードは合流後の値と
                    変化量だけを4列で並べる。「1480→1600」のように両方を1つの枠へ入れると
                    iPhone SEの幅では数字が切れてしまう */}
                {/* ★タクティクスは「その子の素のステータスがそのまま盤面へ入る」ので、
                    パーティが増えるわけではない。増分(+130)を出すと嘘になるため、
                    **素の値 → 盤面に入る値** を出す(2026-09-21 ユーザー指示) */}
                <div className="mh-ph-cell w-full rounded-lg px-1 py-1 grid grid-cols-4 gap-0.5 text-center font-mono" style={{fontSize:'8px'}}>
                  {preview.stats.map(stat=>(
                    <span key={stat.key} className="min-w-0 block">
                      <span className="block text-slate-500 font-black leading-none whitespace-nowrap max-[359px]:text-[6.5px] max-[359px]:tracking-[-0.04em]">{stat.label}</span>
                      {preview.tactics
                        ?(stat.diff>0?<span className="block leading-none text-slate-500">{stat.before} →</span>:null)
                        :([ULTIMATE_SETTING.id,CHAOS_SETTING.id,INFINITY_SETTING.id].includes(specialRuleDifficultyForRun(runMode,difficulty,extremeRunRef.current,extremeDifficulty))&&stat.normalDiff!==stat.diff?<span className="block leading-none text-slate-500">本来 +{stat.normalDiff}</span>:null)}
                      <b className={`block leading-tight ${stat.diff>0?stat.tint:'text-slate-400'}`} style={{fontSize:'9px'}}>{stat.after}</b>
                      {preview.tactics
                        ?null
                        :<span className={`block leading-none ${stat.diff>0?'text-emerald-400':'text-slate-700'}`}>{stat.diff>0?`実際 +${stat.diff}`:'実際 ±0'}</span>}
                    </span>
                  ))}
                </div>
                {/* ★追いつき補正。WAVEを速く抜けるほど厚くなるぶんを、素の値との差として出す */}
                {preview.tactics&&<div data-tactics-join-catchup={Math.round((preview.catchUp-1)*100)} data-tactics-join-turns={preview.catchUpTurns} className={`w-full text-center leading-none font-black ${preview.catchUp>1?'text-emerald-300':'text-slate-500'}`} style={{fontSize:'8px',...JA_LABEL_STYLE}}>{jaWrap(preview.catchUp>1?`追いつき +${Math.round((preview.catchUp-1)*100)}%（${preview.catchUpTurns}ターン残して勝ったぶん）`:'追いつき なし（まだWAVEを抜けていません）')}</div>}
                {/* ★間合いのボーナスの追いつき。あとから埋まった間合いは0から始まるので、
                    合計ダメージから出した値まで引き上げる(すでに上ならそのまま) */}
                {preview.tactics&&<div data-tactics-join-dist-catchup={Math.round((preview.distCatchUp||0)*1000)/10} className={`w-full text-center leading-none font-black ${preview.distCatchUp>0?'text-cyan-300':'text-slate-500'}`} style={{fontSize:'8px',...JA_LABEL_STYLE}}>{jaWrap(preview.distCatchUp>0?`立つ間合いのボーナスを +${((preview.distCatchUp||0)*100).toFixed(1)}% まで引き上げ`:'間合いのボーナスの引き上げ なし')}</div>}
                <div className="mh-ph-cell w-full rounded-lg px-1 py-1 grid grid-cols-4 gap-0.5 text-center font-mono" style={{fontSize:'8px'}}>
                  {preview.apt.map(range=>(
                    <span key={range.idx} className="min-w-0 block">
                      <span className="block text-slate-500 font-black leading-none">{range.label}</span>
                      {specialRuleDifficultyForRun(runMode,difficulty,extremeRunRef.current,extremeDifficulty)===NIGHTMARE_SETTING.id&&range.normalDiff!==range.diff?<span className="block leading-none text-slate-500">通常 {formatAptPct(range.normalDiff)} →</span>:null}
                      <b className={`block leading-tight ${range.diff>0?'text-cyan-300':range.diff<0?'text-red-300':'text-slate-400'}`}>{formatAptPct(range.after)}</b>
                      {/* ★タクティクスは合算しない(その子の適性がその子の攻撃に効く)ので、
                          上の数字がそのままその子のぶん。増分の行は出さない */}
                      {preview.tactics
                        ?null
                        :<span className={`block leading-none ${range.diff>0?'text-emerald-400':range.diff<0?'text-red-400':'text-slate-700'}`}>{range.diff!==0?`${range.normalDiff!==range.diff?'実際 ':''}${formatAptPct(range.diff)}`:'±0'}</span>}
                    </span>
                  ))}
                </div>
              </>);})()}
              {/* 札の「勇者にする ›」は 2026-12-06 束4 でやめた(AT-2611E-117 の決定ボタン「勇者モンに選ぶ」は詳細の窓に残る)。供モン合流はそのまま */}
              {pickMode!=='hero'&&<div className="min-h-[32px] w-full rounded-xl font-black mt-1 flex items-center justify-center gap-1 mh-ph-btn" style={{fontSize:'10px'}}>詳しく見る <ChevronRight size={11}/></div>}
            </>),
          })}
        </button>);})}
        </div>
        {allyCarousel&&<div className="flex justify-center gap-1 py-1 shrink-0">{list.map((m,i)=><button key={m.id} aria-label={`${i+1}体目`} onClick={()=>stepAlly(i-allyCardIndex)} className={`w-1.5 h-1.5 rounded-full ${i===allyCardIndex?'bg-indigo-300 scale-125':'bg-slate-700'}`}/>)}</div>}
          </>);})()}
       </div>
      </div>
      {/* 勇者モン選択・供モン合流の詳細。外枠と上部サマリーは他の画面と同じマスターUIで、
          この画面だけの違いは「現在値 → 合流後」のステータス表記と強化Pの割り振りボタン */}
      {currentPickingMon&&(()=>{
      // ★合流の見せ方は allyJoinPreview に1か所だけ置く。ここで何度も呼ぶと、
      //   タクティクスかどうかの分岐が増えて食い違う
      const joinPreview = pickMode==='hero' ? null : allyJoinPreview(currentPickingMon);
      return renderMonsterDetailModal({
        mon: currentPickingMon,
        masu: currentPickingMon.masuId ? getMasuMon(currentPickingMon.masuId) : null,
        onClose: ()=>setCurrentPickingMon(null),
        zIndex: 31000,
        // 練習中は上にみゅあの帯が出るので、その高さぶん下げて名前と重ならないようにする
        paddingTop: battleTutorial?'calc(4.25rem + env(safe-area-inset-top))':undefined,
        detailOpts: {
  perSlotApt: isTacticsMode(runMode),
  // 一覧カードと同じ allyJoinPreview を通す。以前はここだけ plusStats をそのまま足していたため、
  // ULTIMATE(累計ターンで加算が下がる)では詳細の数値と実際に増える量が食い違っていた
  // ★タクティクスは「その子の素のステータスがそのまま盤面へ入る」ので、
  //   before は素の値・after は盤面に入る値(追いつき補正込み)。見出しもそう書く
  statValues: joinPreview ? joinPreview.stats.map(stat=>[
stat.label, `${stat.before} → ${stat.after}${stat.diff>0?`（+${stat.diff}）`:''}`, stat.diff>0?stat.tint:'text-slate-400',
  ]) : null,
  statTitle: pickMode==='hero' ? '基本ステータス'
    : (joinPreview?.tactics ? '基本ステータス(素の値 → 盤面に入る値)' : '基本ステータス(現在 → 合流後)'),
  // 距離補正は「いまの値 → このモンスターを加えた後の値」で見せる。
  // ★タクティクスは合算しないので、いまの値は 0 から始めて「その子のぶん」を出す
  aptCurrentPct: joinPreview?.tactics ? [0,0,0,0] : [0,1,2,3].map(i=>distTotalBonus(i)),
  // 加算量も実際に足される値(NIGHTMAREの半減込み)で出す
  aptDeltaPct: joinPreview ? joinPreview.apt.map(range=>range.diff) : null,
  aptPointsLabel: currentPickingMon.masuId?<div className="text-[8px] text-amber-300 font-black flex items-center gap-1"><Sparkles size={9}/>強化P: {getMasuMon(currentPickingMon.masuId)?.distAptPoints||0}</div>:null,
  aptExtra: (idx,grade)=>{const pts=currentPickingMon.masuId?(getMasuMon(currentPickingMon.masuId)?.distAptPoints||0):0; const canUp=pts>0 && DIST_APTITUDE_GRADES.indexOf(grade)<DIST_APTITUDE_GRADES.length-1; return canUp?<button onClick={()=>{const updated=spendAptPoint(currentPickingMon.masuId,idx); if(updated) setCurrentPickingMon(mergeMasuIntoMon(updated));}} className="w-full text-[8px] font-black bg-amber-600 text-white rounded py-0.5 active:scale-95">+1</button>:null;},
  extraAfterApt: (<>
{currentPickingMon.masuId&&(getMasuMon(currentPickingMon.masuId)?.distAptPoints||0)>0&&(
  <div className="bg-black/40 p-2 rounded-xl border border-emerald-500/30">
    <div className="text-[9px] text-emerald-400 uppercase font-bold mb-1">ステータス強化(強化P 1つにつき使用・調整中)</div>
    <div className="grid grid-cols-4 gap-1">
      {Object.entries(STAT_POINT_KEYS).map(([key,label])=>(
        <button key={key} onClick={()=>{const updated=spendStatPoint(currentPickingMon.masuId,key); if(updated) setCurrentPickingMon(mergeMasuIntoMon(updated));}} className="flex flex-col items-center gap-0.5 bg-emerald-950/50 border border-emerald-500/30 rounded-lg py-1.5 active:scale-95">
          <span className="text-[9px] text-emerald-300 font-black">{label}</span>
          <span className="text-[10px] text-white font-black">+{STAT_POINT_GAIN[key]||1}</span>
        </button>
      ))}
    </div>
  </div>
)}
{!currentPickingMon.masuId&&!currentPickingMon.debugOnly&&(
  <div className="bg-black/30 p-2 rounded-xl border border-white/5 text-[8px] text-slate-500 font-bold text-center">
    {pickMode==='hero'?'勇者モンとして選び、ラン終了時に登録すると「マスモン」として絆レベル・ステータスを強化できます':'絆レベルの強化は勇者モン(マスモン)のみ対象です'}
  </div>
)}
{currentPickingMon.debugOnly&&<div className="rounded-xl border border-fuchsia-400/50 bg-fuchsia-950/50 p-2 text-center text-[9px] font-black text-fuchsia-200">DEBUG専用・保存、育成、マスモン登録の対象外</div>}
  </>),
        },
        footer: (
          <div className="flex gap-2 shrink-0"><button onClick={()=>setCurrentPickingMon(null)} className="w-2/5 min-h-[48px] bg-slate-800 text-slate-400 rounded-2xl font-black text-sm uppercase active:scale-95">戻る</button><button onClick={()=>advanceRunStage('PICK_SLOT')} className={`flex-1 min-h-[48px] bg-indigo-600 text-white rounded-2xl font-black text-sm uppercase shadow-lg active:scale-95${battleTutorialSpotClass('monDecide')}`}>{pickMode==='hero'?'勇者モンに選ぶ':'この供モンを選ぶ'}</button></div>
        ),
      });
      })()}
    </div>
  
  );
}

function PickProAlliesScreen({
  advanceRunStage, clearSlotUniqueSelection, confirmProParty, getUnlockedBaseMonsterList,
  initialBattleDistanceRef, mainHero, proAllyDetail, proAllyPool, proEditingAllyIndex,
  renderMonsterDetailModal, renderProMonsterRow, runMode, setCurrentPickingMon, setMainHero,
  setProAllyDetail, setProAllyPool, setProEditingAllyIndex, setProHeroPreset, setSlots,
}) {

    const mode=battleModeInfo(runMode);
    const candidates=getUnlockedBaseMonsterList().filter(m=>m.id!==mainHero?.id);
    const need=Math.min(PRO_ALLY_POOL_SIZE,candidates.length);
    const ready=!!mainHero&&proAllyPool.length===need;
    const changeAlly=(m)=>{
      if(!Number.isInteger(proEditingAllyIndex))return;
      setProAllyPool(prev=>{
        const next=[...prev];
        next[proEditingAllyIndex]=m;
        return next.filter(Boolean);
      });
      setProEditingAllyIndex(null);
    };
    const returnToHero=()=>{
      setProAllyDetail(null);
      setProEditingAllyIndex(null);
      setProHeroPreset(mainHero?{heroBaseId:mainHero.id,heroDistance:initialBattleDistanceRef.current}:null);
      setMainHero(null);setSlots([null,null,null,null]);setCurrentPickingMon(null);clearSlotUniqueSelection();advanceRunStage('PICK_HERO');
    };
    return (
    <div style={{position:"absolute",inset:0,backgroundColor:"#020617",zIndex:30000}} className="absolute inset-0 flex flex-col h-full min-h-0 px-4 overflow-hidden" data-screen="pick-pro-allies">
      <div className="mb-2 text-center flex items-center justify-between px-2 shrink-0" style={{paddingTop:'.35rem'}}>
        <button type="button" aria-label="戻る" onClick={returnToHero} className="mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90"><ArrowLeft size={20}/><span className="whitespace-nowrap text-[11px] font-black">戻る</span></button>
        <div className="min-w-0"><h2 className="text-xl font-black italic uppercase tracking-widest truncate" style={{color:mode.color}}>{proEditingAllyIndex===null?'プロモード編成':`供モン${proEditingAllyIndex+1}を変更`}</h2>
        <p data-pick-term-note className="mt-0.5 text-[10px] font-bold leading-snug text-slate-400">勇者モン＝主役 / 供モン＝一緒に戦う仲間(最大3体)</p></div>
        <div className="w-[76px]"></div>
      </div>
      <div className="w-full max-w-md mx-auto flex-1 min-h-0 flex flex-col">
        {proEditingAllyIndex===null?<>
          <div className="shrink-0 w-full mb-2"><AssistantBubble scene="pickProAllies" accent={mode.color} compact/></div>
          <p className="shrink-0 text-[9px] text-slate-400 font-bold text-center mb-2">変えたい枠だけ「変更」を押してください。他の枠はそのまま維持されます。</p>
          <div className="flex-1 overflow-y-auto mh-scroll min-h-0 space-y-1.5 pb-2">
            {[["勇者モン",mainHero],...Array.from({length:need},(_,i)=>[`供モン${i+1}`,proAllyPool[i]])].map(([label,mon],i)=><div key={label} className="min-h-[58px] rounded-2xl border border-white/10 bg-slate-900/80 px-2 py-1.5 flex items-center gap-2">
              <span className={`w-14 shrink-0 text-[9px] font-black ${i===0?'text-amber-300':'text-pink-300'}`}>{label}</span>
              <button disabled={!mon} onClick={()=>setProAllyDetail(mon)} className="flex-1 min-w-0 flex items-center gap-2 text-left disabled:opacity-50" aria-label={mon?`${mon.name}の詳細を見る`:`${label}は未選択`}>
                <span className="w-10 h-10 rounded-full bg-black/40 border border-white/10 flex items-center justify-center overflow-hidden shrink-0">{mon?(mon.imgUrl?<img src={mon.imgUrl} style={monsterArtStyle(mon.imgUrl, undefined, "w-full h-full object-contain", 1)} alt="" className="w-full h-full object-contain"/>:<span className="text-xl">{mon.emoji}</span>):<span className="text-slate-600">＋</span>}</span>
                <span className="min-w-0"><b className="block text-[11px] text-white truncate">{mon?.name||'未選択'}</b>{i===0&&<small className="block text-[8px] text-slate-500">{RANGE_LABELS[initialBattleDistanceRef.current]}距離に配置</small>}</span>
              </button>
              <button onClick={()=>i===0?returnToHero():setProEditingAllyIndex(i-1)} className="min-w-[58px] min-h-[42px] rounded-xl border border-pink-400/50 bg-pink-950/60 text-pink-200 text-[11px] font-black active:scale-95">変更</button>
            </div>)}
          </div>
          <div className="shrink-0 pt-1" style={{paddingBottom:'calc(.25rem + env(safe-area-inset-bottom))'}}><button disabled={!ready} onClick={()=>{recordProRecentParty([mainHero?.id,...proAllyPool.map(m=>m&&m.id)]);confirmProParty();}} className="w-full min-h-[52px] rounded-2xl font-black text-sm active:scale-[.98] disabled:opacity-30" style={{backgroundColor:mode.color,color:'#0f172a'}}>{ready?'この編成で開始':`あと${need-proAllyPool.length}体選んでください`}</button></div>
        </>:<>
          <p className="shrink-0 text-[9px] text-slate-400 font-bold text-center mb-2">この枠に入れるベースモンを1体選んでください。</p>
          <div className="flex-1 min-h-0 pb-2 flex flex-col">
            <ProMonsterGridPicker list={candidates.filter(m=>!proAllyPool.some((chosen,i)=>i!==proEditingAllyIndex&&chosen.id===m.id))}
              selectedId={proAllyPool[proEditingAllyIndex]?.id||null} accent="pink" confirmLabel={`供モン${proEditingAllyIndex+1}にする`} confirmAria={m=>`${m.name}を供モン${proEditingAllyIndex+1}に選ぶ`}
              onSelect={changeAlly} onDetail={setProAllyDetail}/>
          </div>
          <button onClick={()=>setProEditingAllyIndex(null)} className="shrink-0 w-full min-h-[48px] rounded-2xl bg-slate-800 text-slate-300 font-black text-sm mb-1">変更せず戻る</button>
        </>}
        {proAllyDetail&&renderMonsterDetailModal({mon:proAllyDetail,detailOpts:{perSlotApt:isTacticsMode(runMode)},onClose:()=>setProAllyDetail(null),accent:'pink',zIndex:31000,label:`${proAllyDetail.name}のベースモン詳細`,footer:<button onClick={()=>setProAllyDetail(null)} className="w-full min-h-[48px] bg-slate-800 text-slate-300 rounded-2xl font-black text-sm active:scale-95">閉じる</button>})}
      </div>
    </div>);
  
}

function PickSlotScreen({
  battleTutorial, battleTutorialSpotClass, currentPickingMon, distTotalBonus,
  getDistAptitude, onRepick, phasePlan, scenarioPicksSlot, setupMon, slots, wave,
  heroStyleDef = null, heroStyle = null, onHeroStyle = null, perSlotApt = false,
  partnerOffer = null, partnerPick = false, onPartnerPick = null,
}) {
  const mon=currentPickingMon;
  // 勇者モンの初期スタイル(タクティクスで、スタイル式のEXを持つ子を勇者モンにしたときだけ)。
  // 選んでいなければ既定のスタイル(剣士モッチーなら片手剣)
  const pickedStyle=heroStyleDef?(heroStyleDef.styles.some(st=>st.id===heroStyle)?heroStyle:heroStyleDef.defaultStyle):null;
  const monName=mon?.masuName||mon?.name||'';
  return (

    // mh-phase … 背の低い器(横持ち)で、吹き出しと説明を畳んで4つの枠を残す(70-bootstrap.jsx)
    // mh-ph-* … タクティクス新盤面と同じ飾り。4つの枠は盤面と同じ距離の色(零=赤・近=黄・中=緑・遠=青)と模様
    <div data-screen="pick-slot" style={{position:"absolute",inset:0,zIndex:30000,'--ph':'129,140,248'}} className="mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center p-4 text-center overflow-hidden">
      {/* 供モンの合流では、強化フェーズのどこにいるかを出す(ラン開始時の配置では出さない) */}
      {phasePlan&&<PhaseSteps plan={phasePlan} current="slot" nextWave={wave>0?wave+1:null} className="shrink-0 mb-2"/>}
      <div className="shrink-0 flex flex-col items-center">
        {/* 合流する子の後ろでルーンの輪が回り、足元に魔法陣(タクティクスの枠の足元と同じ)。
            はずむ動き(animate-bounce)は絵の高さの1/4ほど上へ跳ぶので、そのぶん上に余白を置く(.mh-phase-bounce-room。絵が小さくなる背の低い画面では余白も小さく。70-bootstrap.jsx)(はずんだときに頭が画面の上で切れていた。2026-10-26 カゲあつくんの見回り) */}
        <div data-pick-hero className="mh-phase-bounce-room relative mb-2 flex items-center justify-center">
          <span aria-hidden="true" className="mh-ph-rune"/>
          <span aria-hidden="true" className="mh-ph-floor"/>
          {mon?.imgUrl?(<DyedMonsterImage baseId={mon.id} src={mon.imgUrl} alt="mon" masuColors={mon.colors} className="mh-phase-hero relative z-10 shrink-0 w-24 h-24 object-contain animate-bounce drop-shadow-[0_0_24px_rgba(129,140,248,0.7)]"/>):(<div className="mh-phase-hero relative z-10 text-6xl animate-bounce drop-shadow-[0_0_24px_rgba(129,140,248,0.7)]">{mon?.emoji}</div>)}
        </div>
        {monName&&<div className="text-[12px] font-black text-white leading-tight">{monName}<span className="text-slate-400">をどこに置く？</span></div>}
        <div className="mh-ph-heading mt-0.5"><h2 className="mh-ph-title text-lg font-black italic uppercase tracking-widest">配置場所を決定せよ</h2></div>
      </div>
      <div className="mh-phase-tall shrink-0 w-full max-w-xs mt-1 mb-1 text-left"><AssistantBubble scene="pickSlot" compact/></div>
      {/* この子の間合い適性を4つまとめて。枠の中にも出すが、置いてある枠には出ないので、
          ここで4距離ぶんを見比べられるようにする */}
      <div data-slot-aptitude className="mh-phase-tall mh-ph-panel shrink-0 w-full max-w-xs mt-1 px-2 py-1.5">
        <div className="mh-ph-panel-label text-[9px] font-black text-left mb-1">このモンスターの間合い適性</div>
        <div className="grid grid-cols-4 gap-1">
          {RANGE_LABELS.map((label,i)=>{const grade=getDistAptitude(mon,i); return (
            <span key={label} className="mh-ph-cell rounded-lg px-1 py-1">
              <span className="block text-[9px] font-black text-slate-400 leading-none">{label}</span>
              <span className={`mt-0.5 inline-block rounded-full border px-1.5 text-[10px] font-black leading-tight ${DIST_APTITUDE_COLOR[grade]}`}>{grade}</span>
              <span className="block text-[9px] font-black font-mono text-slate-300 leading-tight">{formatAptPct(aptGradeToPct(grade))}</span>
            </span>
          );})}
        </div>
      </div>
      {/* ★勇者モンの初期スタイル(2026-09-25 ユーザー指示「勇者モンに選んだときに限り、初期スタイルを選べる」)。
          バトル中にEXで選び直すこともできる。どちらも元のステータスから数え直すので積み重ならない */}
      {heroStyleDef&&(
        <div data-hero-initial-style className="mh-ph-panel shrink-0 w-full max-w-xs mt-1 px-2 py-1.5 text-left">
          <div className="mh-ph-panel-label text-[9px] font-black mb-1">初期スタイル（勇者モンのときだけ選べる）</div>
          <div className="grid grid-cols-3 gap-1">
            {heroStyleDef.styles.map(st=>(
              <button key={st.id} type="button" data-hero-style={st.id} aria-pressed={pickedStyle===st.id}
                onClick={()=>onHeroStyle&&onHeroStyle(st.id)}
                className={`min-h-[40px] rounded-lg border-2 px-1 text-[11px] font-black active:scale-95 ${pickedStyle===st.id?'border-fuchsia-300 bg-fuchsia-700 text-white':'border-white/20 bg-black/40 text-slate-300'}`}>{st.label}</button>
            ))}
          </div>
          <div className="mt-1 text-[9px] font-bold leading-snug text-slate-300">{(heroStyleDef.styles.find(st=>st.id===pickedStyle)||{}).desc}</div>
        </div>
      )}
      {/* ★オリヒメが勇者モンのとき、相方が決まるまで合流のたびに出す(2026-10-27 社長: 案ア)。押してから置いた子が相方になる */}
      {partnerOffer&&(
        <div data-orihime-partner className="mh-ph-panel shrink-0 w-full max-w-xs mt-1 px-2 py-1.5 text-left">
          <button type="button" data-orihime-partner-pick aria-pressed={!!partnerPick}
            onClick={()=>onPartnerPick&&onPartnerPick(!partnerPick)}
            className={`min-h-[44px] w-full rounded-lg border-2 px-2 text-[12px] font-black active:scale-95 ${partnerPick?'border-sky-300 bg-sky-700 text-white':'border-white/20 bg-black/40 text-slate-200'}`}>
            🎐 {partnerPick?'相方にする(このまま置く)':'このモンスターを相方にする'}
          </button>
          <div className="mt-1 text-[9px] font-bold leading-snug text-slate-300">{partnerOffer.heroName}の「天河の契り」の相方になります。相方は1体だけで、置いた距離とのへだたりで効き目が変わります。</div>
        </div>
      )}
      {/* 間合い適性はどこに置いても4距離すべてに入る。ここの%は「このモンスターを加えた後の各距離の補正値」 */}
      {/* タクティクスは合算しない(その距離に立っている子の適性だけが、その子の攻撃に効く)。従来のモードは編成全員ぶんの合算 */}
      <div className="mh-phase-mid shrink-0 text-[10px] text-slate-400 font-bold mt-2 leading-relaxed px-2">{perSlotApt
        ?<>間合い適性は、置いた距離にいるモンスターのぶんだけが、そのモンスターの攻撃に効きます(足し算にはなりません)。<br/>どの距離に誰を置くかで、そのモンスターの適性が決まります。</>
        :<>間合い適性はどこに置いても4距離全てに加算されます。<br/>配置は「敵と同じ距離で攻撃する」ことと、覚える距離撃に影響します。</>}</div>
      {/* 練習中は押せる枠だけを光らせる。枠全体を囲むと「どれを押すのか」が分からなかった */}
      {/* 背の低い端末では、ここが縮んでスクロールする。戻るボタンを画面の外へ押し出さないため。
          となりの教えカードえらび(PickTeachingScreen)と同じ作りにそろえてある */}
      {/* ★すでに誰かが立っている枠は押せないが、以前は 20% の濃さまで落としていて
          「誰がどこにいるのか」がほとんど見えなかった。名前と絵を出したまま、押せないことだけを伝える */}
      <div className="grid grid-cols-2 gap-3 w-full max-w-xs overflow-y-auto min-h-0 p-1 mt-2 flex-1 content-center mh-scroll">
        {slots.map((s,i)=>{const grade=getDistAptitude(mon,i); const now=distTotalBonus(i); const after=now+aptGradeToPct(grade); const open=s===null; const allowed=scenarioPicksSlot(i);
          return(<button key={i} disabled={!open||!allowed} onClick={()=>setupMon(mon,i)} style={{'--i':i}}
            data-ph-range={i} data-ph-on={open&&allowed?'':undefined}
            className={`mh-phase-enter mh-phase-card mh-ph-frame relative overflow-hidden min-h-[96px] rounded-2xl border-2 flex flex-col items-center justify-center gap-1 px-1 py-2 transition-all active:scale-90${scenarioPicksSlot(i)?battleTutorialSpotClass('slots'):''} ${open?(allowed?'':'opacity-20'):'opacity-75 saturate-50'}`}><i aria-hidden="true" className="mh-ph-ring"/>
          <span aria-hidden="true" className="mh-ph-sparkle"/>
          <span className={`relative text-[10px] font-black uppercase px-3 py-0.5 rounded-full ${RANGE_STYLES[i].labelBg} border border-white/30 shadow-md`} style={{boxShadow:'0 0 10px rgba(var(--mh-rc),.6), inset 0 1px 0 rgba(255,255,255,.35)'}}>{RANGE_LABELS[i]}距離</span>
          {open?(<>
            <PlusCircle className={`relative text-white/70${allowed?' animate-pulse':''}`} size={20}/>
            {/* 従来のモードは「合流すると +◯%」(この子が足すぶん)。合流後の合計は勇者モンの詳細の「くわしく」に出す(2026-10-27 社長OK) */}
            <span className={`relative text-[9px] font-black px-2 py-0.5 rounded-full border ${DIST_APTITUDE_COLOR[grade]}`}>{grade} {perSlotApt?`この距離で ${formatAptPct(after)}`:`合流すると ${aptGradeToPct(grade)===0?'+':''}${formatAptPct(aptGradeToPct(grade))}`}</span>
          </>):(<>
            {s.imgUrl?<DyedMonsterImage baseId={s.id} src={s.imgUrl} alt={s.name} masuColors={s.colors} className="relative w-10 h-10 object-contain drop-shadow-md"/>:<span className="relative text-2xl drop-shadow-md">{s.emoji}</span>}
            <span className="relative max-w-full truncate text-[9px] font-black text-white/90">{s.masuName||s.name}<span className="text-white/50">・配置ずみ</span></span>
          </>)}
        </button>);})}
      </div>
      {/* 種族チャレンジは通常の勇者選択(PICK_HERO)を持たないので、選び直しは
          種族チャレンジの編成画面(出撃確認)へ戻す。ここを分けないと、種族の縛りが
          外れた通常の勇者選択へ入り込んでしまう */}
      <button disabled={!!battleTutorial} onClick={onRepick} className="mh-ph-btn shrink-0 mt-2 min-h-[44px] px-4 rounded-full flex items-center gap-2 font-black uppercase text-[10px] active:scale-90 disabled:opacity-25"><ArrowLeft size={14}/> モンスターを選び直す</button>
    </div>
  
  );
}

function PickTeachingScreen({
  battleTutorialSpotClass, confirmPickTeaching, getFullEvolutionDetails, ownedTeachings, phasePlan,
  scenarioPicksTeaching, selectedTeachingCard, setSelectedTeachingCard, slots = null, teachingPool, wave, runMenu = null,
}) {
  // レベルは 0〜2 の3段。カードにも詳細にも同じ段の点を出して、どこまで育つかを見せる
  const TEACHING_MAX_LEVEL=2;
  // 段は菱形の宝石(70-bootstrap.jsx の mh-ph-pip)。色は近くの data-ph-kind(新規=緑・強化=紫・MAX=金)から取る
  const levelPips=(filled,next)=>(
    <span className="flex items-center justify-center gap-2 py-0.5" aria-hidden="true">
      {Array.from({length:TEACHING_MAX_LEVEL+1}).map((_,i)=>(
        <i key={i} className="mh-ph-pip" data-on={i<filled?'':undefined} data-next={i===next?'':undefined}/>
      ))}
    </span>
  );
  const kindOf=(owned,isMax)=>owned?(isMax?'max':'up'):'new';
  return (

    // mh-phase … 背の低い器(横持ち)で吹き出しと説明を畳む目印(70-bootstrap.jsx の @container)。
    // safe-area は body が持っているので、ここでは足さない(41-screen-ui.jsx の注意書き)
    // mh-ph-* … タクティクス新盤面と同じ飾り(濃紺の地・金の縁・回る光の縁・宝石)。--ph は画面の識別色
    <div data-screen="teaching" style={{position:"absolute",inset:0,zIndex:30000,'--ph':'192,132,252'}} className="mh-phase mh-ph-bg absolute inset-0 px-4 py-3 flex flex-col items-center overflow-hidden">
      <div className="mb-2 text-center shrink-0 flex flex-col items-center gap-1">
        {/* WAVEのあとは強化フェーズの並び、ラン開始時は札だけ */}
        {phasePlan
          ? <PhaseSteps plan={phasePlan} current="teaching" nextWave={wave>0?wave+1:null}/>
          : <span className="mh-ph-plate">ASSIST CARD</span>}
        {/* 題名と説明は言葉の切れ目で折る(2026-10-20 改善部 M3「継/承」) */}
        <div className="mh-ph-heading"><h2 className="mh-ph-title text-xl max-[359px]:text-lg font-black italic" style={JA_WRAP_STYLE}>{jaWrap('アシストカードの継承・強化')}</h2></div>
        <p className="mh-phase-tall text-[10px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('1枚選んで、新しく覚えるか、持っているカードを強化します')}</p>
      </div>
      {runMenu&&<RunMenuCorner {...runMenu}/>}
      <div className="mh-phase-tall shrink-0 w-full max-w-sm mb-2"><AssistantBubble scene="pickTeaching" compact/></div>
      {/* 持っているカードとそのレベル。どれを伸ばすか決めるときに、今の手持ちを見比べられるようにする */}
      {ownedTeachings.length>0&&(
        <div data-teaching-owned className="mh-ph-panel shrink-0 w-full max-w-sm mb-2 px-2 py-1.5">
          <div className="mh-ph-panel-label text-[8px] font-black mb-1">所持中のアシストカード</div>
          <div className="flex flex-wrap gap-1.5">
            {ownedTeachings.map(ot=>(
              <span key={ot.uid||ot.id} className="mh-ph-cell flex min-w-0 items-center gap-1 rounded-full py-0.5 pl-0.5 pr-2">
                <span className="mh-ph-medal flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full">{cardIconNode(ot.icon,22,ot.id)}</span>
                <span className="text-[9px] font-black text-purple-100 truncate max-w-[6.5rem]">{BREEDER_EVO_NAMES[ot.id]?.[ot.evoLevel]||ot.name}</span>
                <span className={`shrink-0 text-[8px] font-black font-mono ${ot.evoLevel>=TEACHING_MAX_LEVEL?'text-amber-300':'text-slate-400'}`}>{ot.evoLevel>=TEACHING_MAX_LEVEL?'MAX':`Lv.${ot.evoLevel}`}</span>
              </span>
            ))}
          </div>
        </div>
      )}
      {typeof homeRefreshOn==='function'&&homeRefreshOn()&&<RefreshRunParty slots={slots}/>}
      {/* 練習中は押せるカードだけを光らせる。
          あふれたときに上側へ届かなくならないよう、並びは内側の m-auto で中央へ寄せる */}
      <div className="w-full max-w-sm [@media(orientation:landscape)_and_(max-height:520px)]:max-w-xl mx-auto flex-1 min-h-0 overflow-y-auto mh-scroll flex flex-col">
      {/* 横向きの背の低い画面(844×390 など)は3列にして、カードを低くする。2列のままだと4枚の上半分しか見えなかった(2026-10-27 ヤスリの見回り p11) */}
      <div className={`grid grid-cols-2 gap-x-3 gap-y-4 w-full m-auto px-1 pb-1 pt-3 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-3 [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-2 [@media(orientation:landscape)_and_(max-height:520px)]:gap-y-3`}>
        {teachingPool.map((t,cardIndex)=>{const owned=ownedTeachings.find(ot=>ot.id===t.id); const level=owned?owned.evoLevel:0; const isMax=level>=TEACHING_MAX_LEVEL;
          // カードに出す効果は「選んだあとの段」のもの。MAXは今の段のまま
          const shownLevel=owned?(isMax?level:level+1):0;
          const shownDesc=getFullEvolutionDetails(t)[shownLevel]?.desc||'';
          // 強化できるカードは縁が回って光る(タクティクスの選んだ枠と同じ)。新規=緑・強化=紫・MAX=金の縁と模様
          return(<button key={t.id} disabled={!scenarioPicksTeaching(t.id)} onClick={()=>setSelectedTeachingCard(t)} style={{'--i':cardIndex}}
            data-ph-kind={kindOf(owned,isMax)} data-ph-on={owned&&!isMax?'':undefined}
            className={`mh-phase-enter mh-ph-frame relative p-3 pt-4 rounded-2xl border-2 flex flex-col items-center text-center gap-1.5 transition-all min-h-[176px] [@media(orientation:landscape)_and_(max-height:520px)]:min-h-[132px] [@media(orientation:landscape)_and_(max-height:520px)]:p-2 [@media(orientation:landscape)_and_(max-height:520px)]:pt-3 [@media(orientation:landscape)_and_(max-height:520px)]:gap-1 active:scale-95 disabled:opacity-20${scenarioPicksTeaching(t.id)?battleTutorialSpotClass('teachings'):''}`}><i aria-hidden="true" className="mh-ph-ring"/>
            <span aria-hidden="true" className="mh-ph-sparkle"/>
            {owned&&!isMax&&<span aria-hidden="true" className="mh-ph-shine"/>}
            <span style={{fontSize:'44px'}} className="mh-ph-medal relative rounded-2xl p-1 leading-none">{cardIconNode(t.icon,52,t.id)}</span>
            <div className="relative text-[11px] font-black leading-tight flex flex-col items-center justify-center" style={{textShadow:'0 1px 0 rgba(0,0,0,.85), 0 0 4px rgba(0,0,0,.6)'}}>{owned&&!isMax&&<div className="text-[8px] text-amber-400 mb-0.5 line-through">{BREEDER_EVO_NAMES[t.id][level]}</div>}<div className={owned?"text-white":"text-slate-100"}>{owned?(isMax?BREEDER_EVO_NAMES[t.id][level]:BREEDER_EVO_NAMES[t.id][level+1]):BREEDER_EVO_NAMES[t.id][0]}</div></div>
            {levelPips(owned?level+1:0, isMax?-1:shownLevel)}
            {/* 5行まで出す(3行で切ると320で「ガッツ上…」と効き目が読めなかった。2026-10-27 ジン) */}
            <div className="mh-ph-cell relative w-full flex-1 rounded-lg px-1.5 py-1 text-[9px] font-bold leading-snug text-slate-200" style={{display:'-webkit-box',WebkitLineClamp:5,WebkitBoxOrient:'vertical',overflow:'hidden',...JA_WRAP_STYLE}}>{jaWrap(shownDesc)}</div>
            {/* 新規 / 強化 / MAX の札。文字はカード名の後ろに置く(名前で探す検査がある) */}
            <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[8px] font-black text-white"
              style={{border:'1px solid #f3d27a',background:'linear-gradient(180deg, rgb(var(--mh-rc2)), rgb(var(--mh-rc)) 55%, rgba(var(--mh-rc),.7))',boxShadow:'0 0 0 1px rgba(30,18,4,.9), 0 0 10px rgba(var(--mh-rc),.7)',textShadow:'0 1px 2px rgba(0,0,0,.9)'}}>{owned?(isMax?"MAXレベル":`強化 Lv.${level}→${level+1}`):"新規習得"}</span>
          </button>);
        })}
      </div>
      </div>
      {selectedTeachingCard&&(
        <div className="fixed inset-0 flex items-center justify-center p-6" style={{position:'fixed',inset:0,paddingTop:'max(24px, env(safe-area-inset-top))',paddingBottom:'max(24px, env(safe-area-inset-bottom))',backgroundColor:'rgba(0,0,0,0.85)',zIndex:31000}}>
          <div data-ph-kind={(()=>{const o=ownedTeachings.find(ot=>ot.id===selectedTeachingCard.id); return kindOf(o,!!o&&o.evoLevel>=TEACHING_MAX_LEVEL);})()} data-ph-on=""
            className="mh-phase-pop mh-ph-frame relative rounded-3xl p-6 w-full max-w-xs flex flex-col items-center gap-3 h-auto max-h-full [@media(orientation:landscape)_and_(max-height:520px)]:grid [@media(orientation:landscape)_and_(max-height:520px)]:max-w-xl [@media(orientation:landscape)_and_(max-height:520px)]:h-full [@media(orientation:landscape)_and_(max-height:520px)]:p-4 [@media(orientation:landscape)_and_(max-height:520px)]:gap-x-4 [@media(orientation:landscape)_and_(max-height:520px)]:gap-y-1 [@media(orientation:landscape)_and_(max-height:520px)]:grid-cols-[auto_minmax(0,1fr)] [@media(orientation:landscape)_and_(max-height:520px)]:grid-rows-[auto_auto_minmax(0,1fr)_auto] [@media(orientation:landscape)_and_(max-height:520px)]:items-start"><i aria-hidden="true" className="mh-ph-ring"/>
            {/* 横向きの背の低い画面は左右2列(左: 絵・名前・段の点/右: Lv ごとの表・ボタン)。縦に積むと Lv の表が1行しか見えなかった(2026-10-27 ヤスリの見回り p11) */}
            <span aria-hidden="true" className="mh-ph-sparkle"/>
            {/* 絵の後ろでルーンの輪が回る */}
            <div className="relative shrink-0 flex items-center justify-center [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:justify-self-center" style={{'--ph':'243,210,122'}}>
              <span aria-hidden="true" className="mh-ph-rune"/>
              <span className="mh-ph-medal relative z-10 rounded-2xl p-1.5 text-6xl leading-none">{cardIconNode(selectedTeachingCard.icon,76,selectedTeachingCard.id)}</span>
            </div>
            <h3 className="mh-ph-title relative text-lg font-black shrink-0 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:justify-self-center [@media(orientation:landscape)_and_(max-height:520px)]:text-center">{(()=>{const t=selectedTeachingCard; const owned=ownedTeachings.find(ot=>ot.id===t.id); return BREEDER_EVO_NAMES[t.id][owned?owned.evoLevel:0];})()}</h3>
            {/* 選ぶと何が起きるか(新しく覚える / 何段目へ上がる)を、段の点と一緒に出す */}
            {(()=>{const owned=ownedTeachings.find(ot=>ot.id===selectedTeachingCard.id); const level=owned?owned.evoLevel:0; const isMax=!!owned&&level>=TEACHING_MAX_LEVEL; return (
              <div className="-mt-1 mb-1 flex shrink-0 flex-col items-center gap-1 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-3 [@media(orientation:landscape)_and_(max-height:520px)]:mt-0">
                {levelPips(owned?level+1:0, isMax?-1:(owned?level+1:0))}
                <span className={`text-[10px] font-black ${isMax?'text-amber-300':owned?'text-purple-200':'text-emerald-300'}`}>{owned?(isMax?'MAXレベルです':`Lv.${level} → Lv.${level+1} に強化`):'新しく習得します'}</span>
              </div>
            );})()}
            <div className="relative w-full space-y-2 mb-4 overflow-y-auto min-h-0 flex-1 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-1 [@media(orientation:landscape)_and_(max-height:520px)]:row-span-3 [@media(orientation:landscape)_and_(max-height:520px)]:self-stretch [@media(orientation:landscape)_and_(max-height:520px)]:mb-1">
              {getFullEvolutionDetails(selectedTeachingCard).map(info=>{const owned=ownedTeachings.find(ot=>ot.id===selectedTeachingCard.id); const currentLvl=owned?owned.evoLevel:-1; const isCurrent=info.lvl===currentLvl; const isNext=info.lvl===currentLvl+1;
                return(<div key={info.lvl} className={`p-2 rounded-xl border ${isCurrent?'bg-purple-900/50 border-purple-400':isNext?'bg-amber-900/30 border-amber-400/70 shadow-[0_0_12px_rgba(243,210,122,.3)]':'mh-ph-cell border-white/5'}`}><div className="flex justify-between items-center mb-1"><span className={`text-[9px] font-black ${isCurrent?'text-purple-300':isNext?'text-amber-300':'text-slate-500'}`}>Lv.{info.lvl} {info.name}</span>{isCurrent&&<span className="text-[9px] bg-purple-500 text-white px-1.5 rounded">所持</span>}{isNext&&<span className="text-[8px] bg-amber-600 text-white px-1.5 rounded">{owned?'強化後':'習得後'}</span>}</div><div className="text-[8px] text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(info.desc)}</div></div>);
              })}
            </div>
            <div className="relative flex gap-2 w-full mt-auto shrink-0 [@media(orientation:landscape)_and_(max-height:520px)]:col-start-2 [@media(orientation:landscape)_and_(max-height:520px)]:row-start-4"><button onClick={()=>setSelectedTeachingCard(null)} className="mh-ph-btn flex-1 min-h-[44px] py-3 rounded-xl font-bold text-xs">戻る</button><button onClick={()=>confirmPickTeaching()} className="mh-ph-btn-gold flex-1 min-h-[44px] py-3 rounded-xl font-black text-sm">{ownedTeachings.find(ot=>ot.id===selectedTeachingCard.id)?"強化する":"習得する"}</button></div>
          </div>
        </div>
      )}
    </div>
  
  );
}
