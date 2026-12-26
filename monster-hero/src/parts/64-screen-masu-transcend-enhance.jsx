// ==== 画面: 超越強化(gameState === 'MASU_TRANSCEND_ENHANCE') ====
//
// MonsterHeroGame から切り出した14本目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-9)。
//
// 【この画面ならではの注意】
// ・超越ポイントの割り振りと確定は保存を伴うので、中身は MonsterHeroGame 側に残して props で受ける
// ・この画面は layout-consistency-check が「縦スクロールできる場所がある」を見張っている
//   (ベースから NG のままだが、切り出しでさらに悪くしないこと)

function MasuTranscendEnhanceScreen({
  commitTranscendExchange, commitTranscendFruit, commitTranscendPlan, getMasuMon, masuMonDetail,
  onBack, onMissing, onOpenAutoEnhance, ownedItems, renderPowerBadge, saveMissionProgress,
  setTranscendBulkUnit, setTranscendExchangeError, setTranscendExchangeOpen, setTranscendExchangeWant, setTranscendFruitConfirmAmount,
  setTranscendFruitError, setTranscendFruitItemId, setTranscendFruitOpen, setTranscendPlan, setTranscendResetError,
  setTranscendResetOpen, transcendBulkUnit, transcendExchangeError, transcendExchangeOpen, transcendExchangeWant,
  transcendFruitConfirmAmount, transcendFruitError, transcendFruitItemId, transcendFruitOpen, transcendPlan,
  transcendResetError, transcendResetOpen, useTranscendResetScroll,
})  {

      const countGuard = useCountGuard(); // 変換するポイントの欄が空・0 のあいだは決めさせない(41-screen-ui.jsx)
      const masu = getMasuMon(masuMonDetail.id) || masuMonDetail;
      const base = ALL_PLAYER_MONSTERS[masu.baseId];
      const normalized = normalizeMasuProgression(masu);
      if (!base) { onMissing(); return null; }
      const points = normalized.transcendPoints;
      const psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
      const plan = transcendPlan || { apt:[0,0,0,0], stat:{hp:0,atk:0,def:0,guts:0} };
      const planUsed = plan.apt.reduce((a,b)=>a+b,0) + Object.values(plan.stat).reduce((a,b)=>a+b,0);
      const planLeft = points - planUsed;
      const preview = planUsed>0 ? applyTranscendPlanToMasu(masu, plan) : null;
      const previewMasu = preview ? preview.masu : masu;
      const currentPower = masuPowerOf(masu);
      const previewPower = masuPowerOf(previewMasu);
      // 実際のステータス(元の値＋超越の基礎UP＋通常強化)。マスモン詳細・強化画面と同じ合成結果を使う
      const mergedNow = mergeMasuIntoMon(masu);
      const actualStatOf = (key) => ({ hp:mergedNow?.baseHp, atk:mergedNow?.baseAtk, def:mergedNow?.baseDef, guts:mergedNow?.baseGuts }[key] || 0);
      const baseApt = Array.isArray(base.distAptitude) ? base.distAptitude.slice(0,4) : ['C','C','C','C'];
      const maxGrade = DIST_APTITUDE_GRADES[DIST_APTITUDE_GRADES.length-1];
      const transcendGrade = (idx, extra=0) => raiseAptitudeGrade(baseApt[idx]||'C', normalized.transcendAptBoosts[idx] + extra);
      const aptAtMax = (idx) => transcendGrade(idx, plan.apt[idx]) === maxGrade;
      // 振り分けは通常強化と同じ作法にそろえる(1 / 5 / 10 / MAX・長押しで連続・確定するまで保存しない)
      const changeTranscendPlan = (kind, target, direction) => setTranscendPlan(previous => {
        const q = previous ? {apt:[...previous.apt], stat:{...previous.stat}} : {apt:[0,0,0,0], stat:{hp:0,atk:0,def:0,guts:0}};
        const current = kind==='apt' ? q.apt[target] : (q.stat[target]||0);
        const used = q.apt.reduce((a,b)=>a+b,0) + Object.values(q.stat).reduce((a,b)=>a+b,0);
        const remaining = Math.max(0, points - used);
        let amount = transcendBulkUnit==='MAX' ? (direction>0?remaining:current)
          : Math.min(Number(transcendBulkUnit), direction>0?remaining:current);
        if (kind==='apt' && direction>0) {
          // 基礎の段階もMで止める。今の段階から残り何段階上げられるかで頭打ちにする
          const room = DIST_APTITUDE_GRADES.length - 1 - DIST_APTITUDE_GRADES.indexOf(transcendGrade(target));
          amount = Math.min(amount, Math.max(0, room - current));
        }
        const next = Math.max(0, current + direction*Math.max(0, amount));
        if (kind==='apt') q.apt[target] = next; else q.stat[target] = next;
        return q;
      });
      const addApt = (idx, direction) => changeTranscendPlan('apt', idx, direction);
      const addStat = (key, direction) => changeTranscendPlan('stat', key, direction);
      const setTranscendPlanExact = (kind, target, rawValue) => setTranscendPlan(previous => {
        const q=previous?{apt:[...previous.apt],stat:{...previous.stat}}:{apt:[0,0,0,0],stat:{hp:0,atk:0,def:0,guts:0}};
        const current=kind==='apt'?q.apt[target]:(q.stat[target]||0);
        const used=q.apt.reduce((a,b)=>a+b,0)+Object.values(q.stat).reduce((a,b)=>a+b,0);
        let maxForRow=Math.max(0,points-(used-current));
        if(kind==='apt'){
          const room=DIST_APTITUDE_GRADES.length-1-DIST_APTITUDE_GRADES.indexOf(transcendGrade(target));
          maxForRow=Math.min(maxForRow,Math.max(0,room));
        }
        const next=directEnhancePointAmount(rawValue,maxForRow);
        if(kind==='apt')q.apt[target]=next;else q.stat[target]=next;
        return q;
      });
      // 虹のプシュケーの変換シート。ここで欲しいポイント数を決めてから確定する
      const exchangeMax = transcendPsycheExchange(psycheHave, Number.MAX_SAFE_INTEGER).maxPoints;
      const exchangeWant = Math.max(1, Math.min(Math.max(1, exchangeMax), transcendExchangeWant));
      const exchangeQuote = transcendPsycheExchange(psycheHave, exchangeWant);
      const exchangeShown = countGuard.short ? transcendPsycheExchange(psycheHave, 0) : exchangeQuote; // 見積もりに出す数。欄が空・0 のあいだは0ポイント
      const setWant = (n) => setTranscendExchangeWant(Math.max(1, Math.min(Math.max(1, exchangeMax), n)));
      const openExchange = () => { setTranscendExchangeError(''); setTranscendExchangeWant(exchangeMax>0?1:1); setTranscendExchangeOpen(true); };
      const speciesFruitId = masuSpeciesTranscendFruitItemId(masu.baseId);
      const speciesFruit = speciesTranscendFruitItems()[monsterLineageOf(masu.baseId).main.id];
      const speciesFruitHave = transcendFruitOwnedCount(ownedItems, speciesFruitId);
      const rainbowFruitHave = transcendFruitOwnedCount(ownedItems, RAINBOW_TRANSCEND_FRUIT_ITEM_ID);
      // 【後方互換】種族をモンスター1体単位で作っていたころの実。もう配らないが、持っている人が
      // 使えないままにならないよう、所持しているぶんだけ選択肢へ出す(持っていなければ増えない)
      const legacyFruitChoices = legacySpeciesTranscendFruitsForLineage(masu.baseId)
        .map(item => ({ itemId:item.id, name:`超越の実（旧・${ALL_PLAYER_MONSTERS[item.baseId]?.name||item.baseId}）`, have:transcendFruitOwnedCount(ownedItems, item.id) }))
        .filter(choice => choice.have > 0);
      const fruitChoices = [
        { itemId:speciesFruitId, name:speciesFruit?.name||'対応種族の超越の実', have:speciesFruitHave },
        ...legacyFruitChoices,
        { itemId:RAINBOW_TRANSCEND_FRUIT_ITEM_ID, name:RAINBOW_TRANSCEND_FRUIT_ITEM.name, have:rainbowFruitHave },
      ];
      const hasTranscendFruit = fruitChoices.some(choice => choice.have > 0);
      const selectedFruitHave = transcendFruitOwnedCount(ownedItems, transcendFruitItemId);
      const selectedFruitName = fruitChoices.find(choice => choice.itemId === transcendFruitItemId)?.name || '';
      const openFruit = () => { setTranscendFruitItemId(''); setTranscendFruitConfirmAmount(0); setTranscendFruitError(''); setTranscendFruitOpen(true); };
      const requestFruitUse = async (amount) => {
        if (amount > 1) { setTranscendFruitConfirmAmount(amount); return; }
        await commitTranscendFruit(masu, transcendFruitItemId, amount);
      };
      const runFruitUse = async () => { await commitTranscendFruit(masu, transcendFruitItemId, transcendFruitConfirmAmount); };
      // 超越ポイントリセットの書。振り分け直したいときに、使った超越Pを全部戻す
      const resetScrollHave = ownedItemCount(ownedItems, TRANSCEND_RESET_ITEM_ID);
      const spentPoints = transcendSpentPoints(normalized);
      const openReset = () => { setTranscendResetError(''); setTranscendResetOpen(true); };
      const runReset = async () => {
        const done = await useTranscendResetScroll(masu.id);
        if (done) { await saveMissionProgress('itemUse',1); setTranscendResetOpen(false); }
      };
      const runExchange = async () => {
        const applied = await commitTranscendExchange(masu, exchangeWant);
        if (applied) { setTranscendExchangeOpen(false); setTranscendExchangeWant(1); }
      };
      // 新しい見た目(印 homeRefreshOn): 通常強化と同じ部品 RefreshEnhanceBody に、超越の値を渡すだけ。窓(変換・実・リセット)は下の物をそのまま使う
      const refreshBody = () => {
        const last = DIST_APTITUDE_GRADES.length-1;
        const aptRows = RANGE_LABELS.map((label,idx)=>{ const before=transcendGrade(idx), at=DIST_APTITUDE_GRADES.indexOf(before), added=plan.apt[idx], to=Math.min(last,at+added);
          return { id:`apt${idx}`, inputId:'transcend-apt', label:`${label}距離`, name:`${label}の基礎適性`, before, after:transcendGrade(idx,added), added, canAdd:planLeft>0&&!aptAtMax(idx), locked:points<=0, pips:DIST_APTITUDE_GRADES.map((_,i)=>i<=at?'on':i<=to?'add':''), onUp:()=>addApt(idx,1), onDown:()=>addApt(idx,-1), onExact:(v)=>setTranscendPlanExact('apt',idx,v) }; });
        const statRows = Object.entries(STAT_POINT_KEYS).map(([key,label])=>{ const added=plan.stat[key]||0, before=actualStatOf(key);
          return { id:key, inputId:'transcend-stat', label, name:`${label}の基礎値`, before:before.toLocaleString(), after:(before+added*(STAT_POINT_GAIN[key]||1)).toLocaleString(), added, canAdd:planLeft>0, locked:points<=0, onUp:()=>addStat(key,1), onDown:()=>addStat(key,-1), onExact:(v)=>setTranscendPlanExact('stat',key,v) }; });
        const raised = Object.entries(STAT_POINT_KEYS).map(([key,label])=>[label,normalized.transcendStatPoints[key]||0]).filter(([,v])=>v>0).map(([k,v])=>`${k}+${v}`).join(' ');
        const tools = [{ key:'exchange', 'data-transcend-exchange-open':true, text:'プシュケーを変換', sub:`所持 ${psycheHave.toLocaleString()}`, onClick:openExchange },
          ...(hasTranscendFruit?[{ key:'fruit', 'data-transcend-fruit-open':true, text:'実を使う', sub:`種族${speciesFruitHave}・虹${rainbowFruitHave}`, onClick:openFruit }]:[]),
          { key:'reset', 'data-transcend-reset-open':true, text:'振り直す', sub:`書 ${resetScrollHave}`, disabled:spentPoints<=0||resetScrollHave<=0, onClick:openReset }];
        return <RefreshEnhanceBody key={masu.id} masu={masu} base={base} points={points} planLeft={planLeft} planUsed={planUsed} apt={aptRows} stats={statRows} unit={transcendBulkUnit} onUnit={setTranscendBulkUnit} unitProps={(u)=>({'data-transcend-unit':u})}
          power={currentPower} nextPower={previewPower} pointLabel="超越P" tone={0} pointProps={{'data-transcend-points':true}} tools={tools} scene={normalized.transcended?'transcendence':'masuEnhance'}
          notes={[<React.Fragment key="b"><span>超越で上げた基礎値</span><b>{raised||'まだ無し'}</b></React.Fragment>, <span key="k">基礎値なので、絆ポイントリセット・転生・限界突破をしても残ります</span>, !normalized.transcended&&<span key="n" data-transcend-not-yet>神殿で超越する前でも使えます。上げた分は、超越したあともそのままです</span>]}
          emptyNote="虹のプシュケーを変換すると、超越Pが増えます" commitText={`${planUsed.toLocaleString()}Pで超越強化する`} commitProps={{'data-transcend-commit':true}} onApply={()=>commitTranscendPlan(masu, plan)} onClear={()=>setTranscendPlan(null)}/>;
      };
      return (
        <div data-mh-screen style={{position:"absolute",inset:0,backgroundColor:"#020617",zIndex:30000}} className={`absolute inset-0 overflow-hidden ${SCREEN_SHELL_CLASS}`} data-transcend-enhance={masu.id}>
          <ScreenHead title="超越強化" accent="text-sky-300" note={masu.name} onBack={onBack} backLabel="通常強化へ戻る"
            right={<span className="relative inline-block w-9 h-9 shrink-0">
              <span className="block w-9 h-9 overflow-hidden rounded-full border border-sky-400/40"><DyedMonsterImage baseId={masu.baseId} src={base.iconUrl} alt={masu.name} masuColors={getMasuColors(masu)} className="w-full h-full object-cover"/></span>
              <TranscendenceBadge transcended={normalized.transcended} soulRankStage={normalized.soulRankStage} small/>
            </span>}/>
          <EnhanceModeTabs current="transcend" onNormal={onBack} onAuto={onOpenAutoEnhance} autoOn={normalizeMasuAutoEnhance(masu.autoEnhance).enabled}/>
          {homeRefreshOn()?refreshBody():<>
          {/* 超越の話をするセリフは、正式に超越した個体のときだけにする */}
          <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene={normalized.transcended?'transcendence':'masuEnhance'} compact/></div>
          <div className={`${SCREEN_LIST_CLASS} w-full max-w-md mx-auto space-y-3`}>
            {/* 残りの超越ポイントと、足りないときの入口(プシュケー変換)を1枚にまとめる */}
            <div className="rounded-2xl border border-sky-400/40 bg-sky-950/30 p-3 shadow-xl">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[13px] font-black text-sky-200">超越ポイント</div>
                  <div className="text-[10px] font-bold text-slate-400">通常の強化ポイントとは別枠</div>
                </div>
                <div data-transcend-points className="text-right leading-none">
                  <span className="text-3xl font-black font-mono text-white">{planLeft}</span>
                  <span className="text-[10px] font-bold text-slate-400"> / {points}</span>
                </div>
              </div>
              <button type="button" data-transcend-exchange-open onClick={openExchange} className="mt-3 w-full min-h-[48px] rounded-xl border border-fuchsia-400/60 bg-fuchsia-950/40 text-fuchsia-100 text-[11px] font-black active:scale-95 flex items-center justify-center gap-2">
                <span aria-hidden="true">🌈</span>虹のプシュケーを変換
                <span className="text-[10px] font-mono text-slate-300">所持 🌈{psycheHave.toLocaleString()}</span>
              </button>
              {hasTranscendFruit&&<button type="button" data-transcend-fruit-open onClick={openFruit} className="mt-2 w-full min-h-[48px] rounded-xl border border-emerald-400/60 bg-emerald-950/40 text-emerald-100 text-[11px] font-black active:scale-95 flex items-center justify-center gap-2">
                <span aria-hidden="true">🍎</span>超越の実を使う
                <span className="text-[10px] font-mono text-slate-300">種族 ×{speciesFruitHave}／虹 ×{rainbowFruitHave}</span>
              </button>}
              {/* 振り直し。使った超越Pが1つも無いときは押せない(本を無駄に減らさない) */}
              <button type="button" data-transcend-reset-open disabled={spentPoints<=0||resetScrollHave<=0} onClick={openReset} className="mt-2 w-full min-h-[48px] rounded-xl border border-amber-400/60 bg-amber-950/30 text-amber-100 text-[11px] font-black active:scale-95 disabled:opacity-30 flex items-center justify-center gap-2">
                <span aria-hidden="true">🌠</span>超越ポイントリセット
                <span className="text-[10px] font-mono text-slate-300">書 ×{resetScrollHave}</span>
              </button>
              {spentPoints<=0&&<div className="mt-1 text-[10px] font-bold text-slate-400 text-center">リセットする超越強化がありません</div>}
              {spentPoints>0&&resetScrollHave<=0&&<div className="mt-1 text-[10px] font-bold text-slate-400 text-center">「超越ポイントリセットの書」はマーケットで買えます</div>}
            </div>
            {/* 実際のステータス。超越の基礎UPが全体のどれだけを占めるかを、ここで見て決められる */}
            <div data-transcend-actual-stats className="rounded-2xl border border-sky-400/30 bg-slate-900 p-3">
              <div className="text-[11px] font-black text-sky-200 mb-1.5">現在のステータス（強化分込み）</div>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(STAT_POINT_KEYS).map(([key,label])=>{const up=normalized.transcendStatPoints[key]||0,add=(plan.stat[key]||0)*(STAT_POINT_GAIN[key]||1);return <div key={key} className="rounded-xl bg-black/30 px-2.5 py-1.5">
                  <div className="flex items-baseline justify-between"><span className="text-[10px] font-black text-slate-300">{label}</span><span className="font-mono text-[15px] font-black text-white">{actualStatOf(key)}{add>0&&<span className="text-sky-300 text-[11px]"> →{actualStatOf(key)+add}</span>}</span></div>
                  <div className="text-[9px] font-bold text-slate-400 text-right">超越の基礎UP +{up}</div>
                </div>;})}
              </div>
            </div>
            {/* 振り分け。通常強化(まとめて強化)とまったく同じ並び・同じ操作にそろえている */}
            <div className="bg-slate-900 border border-sky-500/40 rounded-2xl p-3 shadow-xl">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="text-[13px] font-black text-sky-300 flex items-center gap-1.5"><Sparkles size={14}/>基礎値を上げる</div>
                <div className="text-[10px] text-slate-400 font-bold">全項目共通</div>
              </div>
              <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-black/30 mb-3" role="group" aria-label="振り分け単位">
                {[1,5,10,100,'MAX'].map(unit=><button type="button" key={unit} data-transcend-unit={unit} aria-pressed={transcendBulkUnit===unit} onClick={()=>setTranscendBulkUnit(unit)} className={`min-h-[44px] rounded-xl text-[11px] font-black active:scale-95 ${transcendBulkUnit===unit?'bg-sky-500 text-slate-950 shadow':'bg-slate-800 text-slate-300'}`}>{unit==='MAX'?'MAX':`${unit}P`}</button>)}
              </div>
              <div className="mb-3">{renderPowerBadge(previewPower, {before: currentPower, size:'md'})}</div>
              <div className="text-[11px] text-slate-400 font-black mb-1.5">間合い適性<span className="ml-1 text-slate-400">（上限{maxGrade}）</span></div>
              <div className="space-y-1.5 mb-3">
                {RANGE_LABELS.map((label,idx)=>{const before=transcendGrade(idx),after=transcendGrade(idx,plan.apt[idx]),added=plan.apt[idx];return <div key={idx} className="grid grid-cols-[48px_1fr_56px_1fr] items-center gap-1 rounded-xl bg-black/30 p-1.5">
                  <span className={`text-[10px] text-center font-black px-1 py-1 rounded-full ${RANGE_STYLES[idx].labelBg}`}>{label}</span>
                  <div className="text-center font-mono font-black text-[12px]"><span className={DIST_APTITUDE_COLOR[before]}>{before}</span><span className="text-slate-400 mx-1">→</span><span className={added>0?'text-sky-300':'text-slate-300'}>{after}</span></div>
                  <label className="flex items-center gap-0.5 min-w-0"><input data-direct-point-input="transcend-apt" aria-label={`${label}の基礎適性の振り分けポイントを直接入力`} type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" autoComplete="off" value={added} onFocus={e=>e.currentTarget.select()} onChange={e=>setTranscendPlanExact('apt',idx,e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} className="w-full min-w-0 h-11 rounded-xl border border-sky-400/40 bg-slate-950/80 px-0.5 text-center text-[12px] font-mono font-black text-sky-300 outline-none focus:border-sky-300"/><span className="text-[10px] font-black text-sky-300">P</span></label>
                  <div className="grid grid-cols-2 gap-1"><PressRepeatButton aria-label={`${label}の基礎適性を減らす`} disabled={added<=0} onPress={()=>addApt(idx,-1)} className="min-h-[44px] rounded-xl bg-slate-700 text-lg font-black active:scale-95 disabled:opacity-30">−</PressRepeatButton><PressRepeatButton aria-label={`${label}の基礎適性を上げる`} disabled={planLeft<=0||aptAtMax(idx)} onPress={()=>addApt(idx,1)} className="min-h-[44px] rounded-xl bg-sky-600 text-lg font-black active:scale-95 disabled:bg-slate-700 disabled:opacity-30">＋</PressRepeatButton></div>
                </div>;})}
              </div>
              <div className="text-[11px] text-slate-400 font-black mb-1.5">ステータス</div>
              <div className="space-y-1.5">
                {Object.entries(STAT_POINT_KEYS).map(([key,label])=>{const n=plan.stat[key]||0,gain=n*(STAT_POINT_GAIN[key]||1),before=normalized.transcendStatPoints[key],actual=actualStatOf(key);return <div key={key} className="grid grid-cols-[48px_1fr_56px_1fr] items-center gap-1 rounded-xl bg-black/30 p-1.5">
                  <span className="text-[10px] text-center text-sky-200 font-black">{label}</span>
                  <div className="text-center font-mono font-black leading-tight"><div className="text-[12px]"><span className="text-white">{actual}</span><span className="text-slate-400 mx-1">→</span><span className={gain>0?'text-sky-300':'text-slate-300'}>{actual+gain}</span>{gain>0&&<span className="text-sky-300 text-[10px]"> (+{gain})</span>}</div><div className="text-[9px] text-slate-400 font-bold">超越の基礎UP +{before+gain}</div></div>
                  <label className="flex items-center gap-0.5 min-w-0"><input data-direct-point-input="transcend-stat" aria-label={`${label}の基礎値の振り分けポイントを直接入力`} type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" autoComplete="off" value={n} onFocus={e=>e.currentTarget.select()} onChange={e=>setTranscendPlanExact('stat',key,e.currentTarget.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}} className="w-full min-w-0 h-11 rounded-xl border border-sky-400/40 bg-slate-950/80 px-0.5 text-center text-[12px] font-mono font-black text-sky-300 outline-none focus:border-sky-300"/><span className="text-[10px] font-black text-sky-300">P</span></label>
                  <div className="grid grid-cols-2 gap-1"><PressRepeatButton aria-label={`${label}の基礎値を減らす`} disabled={n<=0} onPress={()=>addStat(key,-1)} className="min-h-[44px] rounded-xl bg-slate-700 text-lg font-black active:scale-95 disabled:opacity-30">−</PressRepeatButton><PressRepeatButton aria-label={`${label}の基礎値を上げる`} disabled={planLeft<=0} onPress={()=>addStat(key,1)} className="min-h-[44px] rounded-xl bg-sky-600 text-lg font-black active:scale-95 disabled:bg-slate-700 disabled:opacity-30">＋</PressRepeatButton></div>
                </div>;})}
              </div>
              <div className="text-[10px] text-slate-400 mt-2">＋／−は長押しでも連続調整できます。1Pで基礎ライフ+{STAT_POINT_GAIN.hp}／ちから・丈夫さ・ガッツ+{STAT_POINT_GAIN.atk}／間合い適性1段階（どれも総合力+10相当）。</div>
            </div>
            <div className="text-[10px] font-bold text-slate-400 leading-relaxed">超越強化は「基礎値」を上げるので、絆ポイントリセットの書で通常の強化を戻しても消えません。転生・限界突破でも残ります。確定するまで保存データは変わりません。</div>
            {!normalized.transcended&&<div data-transcend-not-yet className="rounded-xl border border-white/10 bg-black/30 p-3 text-[11px] font-bold text-slate-400 leading-relaxed">この個体はまだ神殿で超越していませんが、超越強化はいつでも使えます。あとで正式に超越しても、ここで上げた基礎値と残っている超越ポイントはそのまま引き継がれます。<br/>神殿の「超越」（Lv上限400→500・超越マーク）は、これまでどおりLv.{MAX_MASU_LEVEL_CAP}・限界突破{FINAL_BREAKTHROUGH_COUNT}回が必要です。</div>}
          </div>
          <div className={`${SCREEN_FOOTER_CLASS} w-full max-w-md mx-auto grid grid-cols-2 gap-2`}>
            <button type="button" onClick={()=>setTranscendPlan(null)} disabled={planUsed<=0} className="mh-button mh-button-secondary min-h-[52px] rounded-xl bg-slate-800 text-slate-200 font-black text-[12px] disabled:opacity-30 active:scale-95">キャンセル</button>
            <button type="button" data-transcend-commit disabled={planUsed<=0} onClick={()=>commitTranscendPlan(masu, plan)} className="mh-button mh-button-primary min-h-[52px] rounded-xl bg-sky-500 text-slate-950 font-black text-[13px] disabled:opacity-30 active:scale-95">この配分で確定（{planUsed}P）</button>
          </div>
          </>}
          {/* 超越ポイントのリセット。何が何点戻るのかを出してから確定させる */}
          {transcendResetOpen&&(
            <div data-transcend-reset-sheet role="dialog" aria-modal="true" aria-label="超越ポイントをリセット" className="absolute inset-0 flex items-end justify-center" style={{zIndex:30500,backgroundColor:'rgba(2,6,23,0.86)'}} onClick={()=>setTranscendResetOpen(false)}>
              <div className="w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border-t border-x border-amber-400/40 bg-slate-900 p-4 space-y-3" style={{maxHeight:'calc(100% - env(safe-area-inset-top))',paddingBottom:'calc(1rem + env(safe-area-inset-bottom))'}} onClick={e=>e.stopPropagation()}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-amber-200 flex items-center gap-1.5"><span aria-hidden="true">🌠</span>超越ポイントをリセットしますか？</h3>

                </div>
                <div className="rounded-xl border border-amber-400/30 bg-amber-950/25 p-3 space-y-1 text-[10px] font-black">
                  <div className="flex justify-between"><span className="text-slate-300">使用済み超越P</span><span className="font-mono text-white">{spentPoints}P</span></div>
                  <div className="flex justify-between"><span className="text-slate-300">未使用超越P</span><span className="font-mono text-white">{points}P</span></div>
                  <div className="flex justify-between pt-1 border-t border-white/10"><span className="text-slate-300">リセット後の未使用超越P</span><span className="font-mono text-amber-200">{points + spentPoints}P</span></div>
                  <div className="flex justify-between"><span className="text-slate-300">超越ポイントリセットの書</span><span className="font-mono text-white">×{resetScrollHave} → ×{Math.max(0, resetScrollHave - 1)}</span></div>
                </div>
                <div className="text-[11px] font-bold text-slate-400 leading-relaxed">超越で上げた基礎ステータスと基礎の間合い適性が元へ戻り、そのぶんの超越ポイントが未使用へ返ります。絆レベル・絆経験値・Lv上限・超越済みかどうか・限界突破・転生回数・通常の強化は変わりません。<b className="text-amber-200">交換に使った虹のプシュケーは戻りません。</b></div>
                {transcendResetError&&<div className="text-[10px] font-black text-red-400">{transcendResetError}</div>}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={()=>setTranscendResetOpen(false)} className="mh-button mh-button-secondary min-h-[52px] rounded-xl bg-slate-800 text-slate-200 font-black text-[12px] active:scale-95">キャンセル</button>
                  <button type="button" data-transcend-reset-commit disabled={spentPoints<=0||resetScrollHave<=0} onClick={runReset} className="mh-button mh-button-primary min-h-[52px] rounded-xl bg-amber-500 text-slate-950 font-black text-[13px] disabled:opacity-30 active:scale-95">書を1冊使ってリセット</button>
                </div>
              </div>
            </div>
          )}
          {/* 虹のプシュケーの変換。振り分けの画面と混ざるとごちゃつくので、専用のシートへ分けている */}
          {transcendExchangeOpen&&(
            <div data-transcend-exchange-sheet role="dialog" aria-modal="true" aria-label="虹のプシュケーを変換" className="absolute inset-0 flex items-end justify-center" style={{zIndex:30500,backgroundColor:'rgba(2,6,23,0.86)'}} onClick={()=>setTranscendExchangeOpen(false)}>
              <div className="w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border-t border-x border-fuchsia-400/40 bg-slate-900 p-4 space-y-3" style={{maxHeight:'calc(100% - env(safe-area-inset-top))',paddingBottom:'calc(1rem + env(safe-area-inset-bottom))'}} onClick={e=>e.stopPropagation()}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-fuchsia-200 flex items-center gap-1.5"><span aria-hidden="true">🌈</span>虹のプシュケーを変換</h3>

                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-black/30 p-2.5 text-center"><div className="text-[10px] font-black text-slate-400">所持している虹のプシュケー</div><div className="font-mono text-lg font-black text-white">{psycheHave.toLocaleString()}</div></div>
                  <div className="rounded-xl bg-black/30 p-2.5 text-center"><div className="text-[10px] font-black text-slate-400">交換レート</div><div className="font-mono text-[11px] font-black text-fuchsia-200">🌈{TRANSCEND_PSYCHE_PER_POINT.toLocaleString()} → 1P</div></div>
                </div>
                {exchangeMax<=0
                  ? <div className="rounded-xl border border-amber-500/40 bg-amber-950/25 p-3 text-center text-[11px] font-black text-amber-200">虹のプシュケーが {TRANSCEND_PSYCHE_PER_POINT.toLocaleString()} 個そろうと変換できます（あと {(TRANSCEND_PSYCHE_PER_POINT-psycheHave).toLocaleString()}）。</div>
                  : <>
                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-xl bg-black/30 p-2.5">
                      <PressRepeatButton aria-label="変換するポイントを減らす" disabled={exchangeWant<=1} onPress={()=>setWant(exchangeWant-1)} className="min-h-[44px] rounded-xl bg-slate-700 text-xl font-black disabled:opacity-30">−</PressRepeatButton>
                      <div className="flex items-center justify-center gap-1 leading-none">{/* 変換するポイントは直接打ち込める(2026-11-07 社長)。変換できる数を超えたらそこへ合わせる */}<CountInput value={exchangeWant} min={1} max={exchangeMax} onChange={setWant} onShort={countGuard.onShort} unit="P" label="変換するポイント" className="w-20" dataAttrs={{'data-transcend-exchange-want':exchangeWant}}/><span className="text-[10px] font-bold text-slate-400">P</span></div>
                      <PressRepeatButton aria-label="変換するポイントを増やす" disabled={exchangeWant>=exchangeMax} onPress={()=>setWant(exchangeWant+1)} className="min-h-[44px] rounded-xl bg-fuchsia-700 text-xl font-black disabled:bg-slate-700 disabled:opacity-30">＋</PressRepeatButton>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[['1P',1],['5P',5],['MAX',exchangeMax]].map(([label,amount])=>(
                        <button key={label} data-transcend-exchange={label} disabled={amount>exchangeMax} onClick={()=>setWant(amount)} className={`min-h-[44px] rounded-xl text-[11px] font-black active:scale-95 disabled:opacity-30 ${exchangeWant===Math.min(amount,exchangeMax)?'bg-fuchsia-600 text-white':'bg-slate-800 text-slate-300'}`}>{label}</button>
                      ))}
                    </div>
                    <div className="rounded-xl border border-fuchsia-400/30 bg-fuchsia-950/25 p-3 space-y-1 text-[10px] font-black">
                      <div className="flex justify-between"><span className="text-slate-300">使う🌈</span><span className="font-mono text-white">{exchangeShown.psycheCost.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span className="text-slate-300">交換後の🌈</span><span className="font-mono text-white">{exchangeShown.nextPsyche.toLocaleString()}</span></div>
                      <div className="flex justify-between"><span className="text-slate-300">超越ポイント</span><span className="font-mono text-fuchsia-200">{points} → {points+exchangeShown.points}</span></div>
                    </div>
                    <div className="text-[11px] font-bold text-slate-400">{countGuard.note?<span data-transcend-exchange-note role="alert" className="text-red-300">1ポイント以上を入れてください。</span>:<>{TRANSCEND_PSYCHE_PER_POINT.toLocaleString()}個に満たない端数は消費しません。</>}変換したポイントは、いま開いている「{masu.name}」に入ります。</div>
                  </>}
                {transcendExchangeError&&<div className="text-[10px] font-black text-red-400">{transcendExchangeError}</div>}
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={()=>setTranscendExchangeOpen(false)} className="mh-button mh-button-secondary min-h-[52px] rounded-xl bg-slate-800 text-slate-200 font-black text-[12px] active:scale-95">閉じる</button>
                  <button type="button" data-transcend-exchange-commit disabled={!exchangeQuote.ok} {...countGuard.press} onClick={countGuard.guard(runExchange)} className="mh-button mh-button-primary min-h-[52px] rounded-xl bg-fuchsia-600 text-white font-black text-[13px] disabled:opacity-30 active:scale-95">この内容で変換</button>
                </div>
              </div>
            </div>
          )}
          {transcendFruitOpen&&(
            <div data-transcend-fruit-sheet role="dialog" aria-modal="true" aria-label="超越の実を使う" className="absolute inset-0 flex items-end justify-center" style={{zIndex:30500,backgroundColor:'rgba(2,6,23,0.86)'}} onClick={()=>setTranscendFruitOpen(false)}>
              <div className="w-full max-w-md overflow-y-auto overscroll-contain rounded-t-2xl border-t border-x border-emerald-400/40 bg-slate-900 p-4 space-y-3" style={{maxHeight:'calc(100% - env(safe-area-inset-top))',paddingBottom:'calc(1rem + env(safe-area-inset-bottom))'}} onClick={e=>e.stopPropagation()}>
                <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-black text-emerald-200">🍎 超越の実を使う</h3></div>
                <p className="text-[11px] font-bold text-slate-400">使用する実を選んでください。虹の実が自動で代用されることはありません。</p>
                <div className="grid grid-cols-2 gap-2">
                  {fruitChoices.map(({itemId,name,have})=><button key={itemId} data-transcend-fruit-select={itemId} disabled={have<=0} aria-pressed={transcendFruitItemId===itemId} onClick={()=>{setTranscendFruitItemId(itemId);setTranscendFruitConfirmAmount(0);setTranscendFruitError('');}} className={`mh-button mh-button-secondary min-h-[64px] rounded-xl border p-2 text-[11px] font-black active:scale-95 disabled:opacity-30 ${transcendFruitItemId===itemId?'border-emerald-200 bg-emerald-600 text-white ring-2 ring-emerald-200':'border-white/10 bg-slate-800 text-slate-200'}`}><span className="block leading-tight">{name}</span><span className="mt-1 block font-mono text-[12px]">所持 ×{have}</span></button>)}
                </div>
                {!transcendFruitItemId?<div className="rounded-xl bg-black/30 p-3 text-center text-[10px] font-black text-amber-200">使う実を選んでください</div>:<>
                  <div className="grid grid-cols-3 gap-2">{[[1,'1'],[10,'10'],[selectedFruitHave,'MAX']].map(([amount,label])=><button key={label} data-transcend-fruit-amount={label} disabled={selectedFruitHave<amount||amount<=0} onClick={()=>requestFruitUse(amount)} className="min-h-[44px] rounded-xl bg-emerald-700 text-sm font-black active:scale-95 disabled:opacity-30">{label}</button>)}</div>
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-950/25 p-3 text-[10px] font-black"><div className="flex justify-between"><span className="text-slate-300">現在の超越ポイント</span><span className="font-mono">{points}P</span></div><div className="flex justify-between"><span className="text-slate-300">使用後（選択中）</span><span className="font-mono text-emerald-200">{points} → {points+(transcendFruitConfirmAmount||1)}P</span></div></div>
                </>}
                {transcendFruitConfirmAmount>1&&<div data-transcend-fruit-confirm className="rounded-xl border border-amber-400/40 bg-amber-950/25 p-3 space-y-2"><div className="text-[11px] font-black text-amber-200">{selectedFruitName}を{transcendFruitConfirmAmount}個使いますか？</div><div className="text-[10px] font-bold text-slate-300">所持 ×{selectedFruitHave} → ×{selectedFruitHave-transcendFruitConfirmAmount}<br/>超越ポイント {points}P → {points+transcendFruitConfirmAmount}P</div><div className="grid grid-cols-2 gap-2"><button type="button" onClick={()=>setTranscendFruitConfirmAmount(0)} className="mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black active:scale-95">← 戻る</button><button type="button" data-transcend-fruit-commit onClick={runFruitUse} className="mh-button mh-button-primary min-h-[44px] rounded-xl bg-amber-500 text-slate-950 text-[12px] font-black active:scale-95">使用を確定</button></div></div>}
                {transcendFruitError&&<div className="text-[10px] font-black text-red-400">{transcendFruitError}</div>}
                <button type="button" onClick={()=>setTranscendFruitOpen(false)} className="mh-button mh-button-secondary min-h-[52px] w-full rounded-xl bg-slate-800 text-slate-200 text-[12px] font-black active:scale-95">閉じる</button>
              </div>
            </div>
          )}
        </div>
      );
    
}
