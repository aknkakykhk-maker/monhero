// ==== 画面: 魂格特性(gameState === 'MASU_SOUL_TRAITS') ====
//
// MonsterHeroGame から切り出した13本目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-9)。
//
// 【この画面ならではの注意】
// ・特性の確定と振り直しは保存を伴うので、中身は MonsterHeroGame 側の
//   commitSoulTrait* に残し、props で受けて呼ぶだけ
// ・二重実行を止める soulTraitProcessing は真偽値で受け取る
// ・この画面にタイマーは無い

function MasuSoulTraitsScreen({
  commitSoulCrystalUse, setSoulCrystalOpen, soulCrystalOpen,
  commitSoulTraitRespec, commitSoulTraitUpgrade, getMasuMon, masuMonDetail, monsterRosterIds,
  onClose, ownedItems, setSoulTraitDraftLevels, setSoulTraitError, setSoulTraitRespecOpen,
  setSoulTraitSelectedId, setSoulTraitTab, soulTraitDraftLevels, soulTraitError, soulTraitProcessingRef,
  soulTraitRespecOpen, soulTraitSelectedId, soulTraitTab,
})   {

      const sourceMasu=masuMonDetail ? (getMasuMon(masuMonDetail.id)||masuMonDetail) : null;
      if(!sourceMasu)return null;
      const masu=normalizeMasuProgression(sourceMasu);
      const level=masuBondLevelInfo(masu).level;
      const unlocked=masu.soulRankStage>=1;
      const stageStep=soulRankEvolutionForStage(masu.soulRankStage);
      const stageLabel=stageStep?.label||'魂格未解放';
      const accent=stageStep?.accent||'#94a3b8';
      const earned=soulPointEarned(masu);
      const spent=soulTraitSpentPoints(masu);
      const available=soulTraitAvailablePoints(masu);
      const scrollHave=ownedItemCount(ownedItems,SOUL_RANK_RESPEC_ITEM_ID);
      const crystalHave=ownedItemCount(ownedItems,SOUL_CRYSTAL_ITEM_ID);
      const bonusPoints=normalizeSoulBonusPoints(masu.soulBonusPoints);
      const traits=SOUL_TRAIT_DEFINITIONS.filter(trait=>trait.category===soulTraitTab);
      const selected=soulTraitSelectedId?SOUL_TRAIT_BY_ID[soulTraitSelectedId]:null;
      const maxUpgrade=selected?maxSoulTraitUpgradeLevels(masu,selected.id):0;
      const draft=selected?Math.max(0,Math.min(maxUpgrade,Math.floor(Number(soulTraitDraftLevels)||0))):0;
      const currentLevel=selected?soulTraitLevel(masu,selected.id):0;
      const currentEffect=selected?soulTraitEffectValue(masu,selected.id):0;
      const afterLevel=selected?currentLevel+draft:0;
      const afterEffect=selected?afterLevel*selected.effectPerLevel:0;
      const draftCost=selected?draft*selected.costPerLevel:0;
      const closeScreen=()=>{onClose();};
      const openTrait=(trait)=>{const max=maxSoulTraitUpgradeLevels(masu,trait.id);setSoulTraitSelectedId(trait.id);setSoulTraitDraftLevels(max>0?1:0);setSoulTraitError('');};
      const addDraft=(amount)=>setSoulTraitDraftLevels(prev=>Math.max(0,Math.min(maxUpgrade,Math.floor(Number(prev)||0)+amount)));
      // M/B管理の現在セットは8体の候補。魂格特性の実戦値プレビューは、その中のマスモンだけを合成して見せる。
      // 実戦では実際に参加した個体だけでSTEP4の同じ正本を再計算するため、ここでは「編成セット内」の値と明示する。
      const rosterSoulMasus=monsterRosterIds
        .filter(entry=>String(entry||'').startsWith('masu:'))
        .map(entry=>getMasuMon(String(entry).slice(5)))
        .filter(Boolean);
      const inCurrentRoster=rosterSoulMasus.some(entry=>String(entry.id)===String(masu.id));
      const currentPartyPreview=inCurrentRoster?soulTraitPartyPreview(rosterSoulMasus):null;
      const draftUpgrade=selected&&draft>0?buildSoulTraitUpgrade(masu,selected.id,draft):null;
      const afterPartyPreview=currentPartyPreview&&draftUpgrade
        ? soulTraitPartyPreview(rosterSoulMasus.map(entry=>String(entry.id)===String(masu.id)?draftUpgrade.nextMasu:entry))
        : currentPartyPreview;
      const pctText=(value)=>`${(Number(value)||0).toFixed(1).replace(/\.0$/,'')}%`;
      const partyPreviewRows=currentPartyPreview&&afterPartyPreview?[
        {label:'最終被ダメ軽減',before:currentPartyPreview.damageReduction,after:afterPartyPreview.damageReduction,format:pctText},
        {label:'回避E',before:currentPartyPreview.evasion,after:afterPartyPreview.evasion,format:pctText},
        {label:'反射R',before:currentPartyPreview.reflect,after:afterPartyPreview.reflect,format:pctText},
        {label:'吸収A',before:currentPartyPreview.absorb,after:afterPartyPreview.absorb,format:pctText},
        {label:'特殊防御',before:currentPartyPreview.specialDefenseRate,after:afterPartyPreview.specialDefenseRate,format:pctText},
        {label:'威圧',before:currentPartyPreview.intimidate,after:afterPartyPreview.intimidate,format:pctText},
        {label:'自動ガッツ回復',before:(currentPartyPreview.autoGutsMultiplier-1)*100,after:(afterPartyPreview.autoGutsMultiplier-1)*100,format:pctText},
        {label:'カード増加',before:currentPartyPreview.coordinationCardBonus,after:afterPartyPreview.coordinationCardBonus,format:value=>`+${value}枚`},
      ].filter(row=>Math.abs(row.after-row.before)>1e-9):[];
      return <div data-mh-screen data-soul-trait-screen className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="魂格特性" accent="text-sky-200" onBack={closeScreen} backLabel="マスモン詳細へ戻る"
          note={<span className="text-[11px] font-black text-slate-300">{masu.name}</span>}
          right={<div className="text-right"><div className="text-[11px] font-black" style={{color:accent}}>{stageLabel}</div><div className="text-[10px] font-mono font-bold text-slate-400">Lv.{level}</div></div>}/>
        {homeRefreshOn()?<RefreshTempleHead masu={sourceMasu} base={ALL_PLAYER_MONSTERS[sourceMasu.baseId]} tone={0} watch={spent+earned} sub={<>{stageLabel} ・ Lv <b>{level}</b></>} bigLabel="使える魂格P" big={available} chips={[['使った',spent],['もらった',earned]]}/>:<div data-soul-points className="shrink-0 grid grid-cols-3 gap-1.5 mb-2">
          <div className="rounded-xl border border-white/10 bg-sky-950/30 px-2 py-2 text-center"><div className="text-[10px] text-slate-400 font-black">未使用 魂格P</div><div className="text-lg font-black text-sky-300">{available}</div></div>
          <div className="rounded-xl border border-white/10 bg-violet-950/30 px-2 py-2 text-center"><div className="text-[10px] text-slate-400 font-black">使用済み</div><div className="text-lg font-black text-violet-300">{spent}</div></div>
          <div className="rounded-xl border border-white/10 bg-amber-950/30 px-2 py-2 text-center"><div className="text-[10px] text-slate-400 font-black">総獲得</div><div className="text-lg font-black text-amber-300">{earned}</div></div>
        </div>}
        {inCurrentRoster?<div data-soul-trait-party-preview className="shrink-0 mb-2 rounded-xl border border-emerald-500/60 bg-emerald-950/20 px-3 py-2">
          <div className="flex items-center justify-between gap-2"><div className="text-[11px] font-black text-emerald-200">現在の編成セット内・合成後効果</div><div className="text-[10px] font-black text-slate-400">マスモン {rosterSoulMasus.length}体</div></div>
          <div className="mt-1 grid grid-cols-4 gap-1 text-center">
            <div className="rounded-xl bg-black/30 p-1"><div className="text-[10px] text-slate-400">被ダメ軽減</div><div className="text-[11px] font-black text-emerald-300">{pctText(currentPartyPreview.damageReduction)}</div></div>
            <div className="rounded-xl bg-black/30 p-1"><div className="text-[10px] text-slate-400">特殊防御</div><div className="text-[11px] font-black text-cyan-300">{pctText(currentPartyPreview.specialDefenseRate)}</div></div>
            <div className="rounded-xl bg-black/30 p-1"><div className="text-[10px] text-slate-400">威圧</div><div className="text-[11px] font-black text-violet-300">{pctText(currentPartyPreview.intimidate)}</div></div>
            <div className="rounded-xl bg-black/30 p-1"><div className="text-[10px] text-slate-400">カード</div><div className="text-[11px] font-black text-amber-300">+{currentPartyPreview.coordinationCardBonus}</div></div>
          </div>
          <div className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400">回避E {pctText(currentPartyPreview.evasion)} ／ 反射R {pctText(currentPartyPreview.reflect)} ／ 吸収A {pctText(currentPartyPreview.absorb)} ／ 自動ガッツ回復 ×{currentPartyPreview.autoGutsMultiplier.toFixed(3)}。実戦では実際に参加した個体だけで再計算します。</div>
        </div>:<div data-soul-trait-party-preview-empty className="shrink-0 mb-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-center text-[10px] font-bold text-slate-400">この個体は現在の編成セットに入っていないため、合成後効果プレビューは表示しません。</div>}
        {!unlocked&&<div data-soul-trait-locked className="shrink-0 mb-2 rounded-xl border border-amber-500/60 bg-amber-950/30 px-3 py-2 text-center text-[10px] font-black text-amber-200">Lv500到達＋魂格進化Ⅰで解放<br/><span className="text-[10px] font-bold text-slate-300">特性一覧と必要魂格Pは先に確認できます</span></div>}
        <div className="mb-2 grid shrink-0 gap-2" role="tablist" aria-label="魂格特性カテゴリ"
          style={{gridTemplateColumns:`repeat(${Math.max(1,SOUL_TRAIT_CATEGORIES.length)},minmax(0,1fr))`}}>
          {SOUL_TRAIT_CATEGORIES.map(category=><button key={category.id} type="button" role="tab" aria-selected={soulTraitTab===category.id} onClick={()=>{setSoulTraitTab(category.id);setSoulTraitSelectedId(null);setSoulTraitDraftLevels(0);}} className={`min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight active:scale-95 ${soulTraitTab===category.id?'bg-sky-600 text-white':'border border-white/10 bg-slate-900 text-slate-400'}`} style={soulTraitTab===category.id?{boxShadow:'0 3px 12px #0006'}:undefined}>{category.label}</button>)}
        </div>
        <div data-soul-trait-list={soulTraitTab} className={`${SCREEN_LIST_CLASS} space-y-2 pb-3`}>
          {traits.length===0&&<ScreenEmpty emoji="🔮" lines={['このカテゴリの魂格特性はまだありません。','ほかのカテゴリを選んでください。']}/>}
          {traits.map(trait=>{
            const traitLevel=soulTraitLevel(masu,trait.id);
            const effect=soulTraitEffectValue(masu,trait.id);
            const maxed=Number.isFinite(trait.maxLevel)&&traitLevel>=trait.maxLevel;
            return <button type="button" key={trait.id} data-soul-trait-card={trait.id} data-lv={traitLevel>0?'':undefined} onClick={()=>openTrait(trait)} className="w-full min-h-[72px] mh-panel rounded-2xl border border-white/10 bg-slate-900 p-3 text-left active:scale-[.99]">{homeRefreshOn()&&<RefreshGainLight value={traitLevel}/>}
              <div className="flex items-start justify-between gap-2"><div className="min-w-0"><div className="text-[12px] font-black text-white">{trait.name}</div><div className="mt-0.5 text-[10px] font-bold leading-relaxed text-slate-400">{helpWrap(trait.desc)}</div></div><div className="shrink-0 text-right"><div className="text-[10px] font-black text-sky-300">{traitLevel>0?`Lv.${traitLevel}`:'未習得'}</div>{traitLevel>0&&<div className="text-[10px] font-mono font-black text-emerald-300">{formatSoulTraitEffect(trait,effect)}</div>}</div></div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] font-black"><span className="text-slate-400">{trait.id==='coordination'?'習得':'1段階'} {trait.costPerLevel}P</span><span className={maxed?'text-amber-300':unlocked&&maxSoulTraitUpgradeLevels(masu,trait.id)>0?'text-sky-300':'text-slate-400'}>{maxed?'MAX':!unlocked?'閲覧のみ':!homeRefreshOn()?'タップして強化':maxSoulTraitUpgradeLevels(masu,trait.id)>0?'強化できる':'魂格Pが足りない'}</span></div>
            </button>;
          })}
          <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[10px] font-bold leading-relaxed text-slate-400">魂格特性による総合力加算：使用済み魂格P {spent} × 10 = <b className="text-amber-300">+{spent*10}</b><br/>実戦での合成後効果・攻撃予測への反映は、戦闘接続時に同じ特性データから計算します。</div>
        </div>
        <div className={SCREEN_FOOTER_CLASS}>
          <div className="mb-2 flex items-center gap-2">
            <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-2"><div className="text-[10px] font-black text-slate-400">{homeRefreshOn()?'':`${SOUL_CRYSTAL_ITEM.emoji} `}{SOUL_CRYSTAL_ITEM.name}</div><div className={`text-[11px] font-black ${crystalHave>0?'text-fuchsia-300':'text-slate-400'}`}>所持 {crystalHave}個{bonusPoints>0?`(使った分 +${bonusPoints}P)`:''}</div></div>
            <button type="button" data-soul-crystal-open disabled={crystalHave<=0||soulTraitProcessingRef.current} onClick={()=>{setSoulTraitError('');setSoulCrystalOpen(true);}} className="min-h-[48px] shrink-0 rounded-xl bg-fuchsia-700 px-4 text-[11px] font-black text-white active:scale-95 disabled:opacity-30">結晶を使う</button>
          </div>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1 rounded-xl border border-white/10 bg-slate-900 px-3 py-2"><div className="text-[10px] font-black text-slate-400">魂格再編の書</div><div className={`text-[11px] font-black ${scrollHave>0?'text-cyan-300':'text-slate-400'}`}>所持 {scrollHave}冊</div></div>
            <button type="button" data-soul-trait-respec-open disabled={(spent<=0&&bonusPoints<=0)||scrollHave<=0||soulTraitProcessingRef.current} onClick={()=>{setSoulTraitError('');setSoulTraitRespecOpen(true);}} className="min-h-[48px] shrink-0 rounded-xl bg-cyan-700 px-4 text-[11px] font-black text-white active:scale-95 disabled:opacity-30">全リセット</button>
          </div>
        </div>
        {soulTraitError&&<div className="shrink-0 mt-1 text-center text-[11px] font-black text-red-400">{soulTraitError}</div>}

        {selected&&<ModalSheet label={`${selected.name}の魂格特性強化`} zIndex={32000} dataProps={{'data-soul-trait-sheet':'','data-soul-trait-upgrade-sheet':''}}
          title={<>{selected.name}<small className="mh-gd-count">{selected.desc}</small></>}
          footer={<><ModalSheetButton back onClick={()=>{setSoulTraitSelectedId(null);setSoulTraitDraftLevels(0);setSoulTraitError('');}}>閉じる</ModalSheetButton>
            {!unlocked?null:selected.id==='coordination'?<ModalSheetButton kind="go" data-soul-trait-learn data-soul-trait-learn-coordination disabled={maxUpgrade<=0||soulTraitProcessingRef.current} onClick={()=>commitSoulTraitUpgrade(masu.id,selected.id,1)}>{currentLevel>=1?'習得済み':'習得する 200P'}</ModalSheetButton>
            :<ModalSheetButton kind="go" data-soul-trait-confirm disabled={draft<=0||soulTraitProcessingRef.current} onClick={()=>commitSoulTraitUpgrade(masu.id,selected.id,draft)}>強化を決定</ModalSheetButton>}</>}>
          <div className="mh-win-cols">
            <div>
            <WinRows rows={[['現在',`Lv.${currentLevel}　${formatSoulTraitEffect(selected,currentEffect)}`],['強化後',`Lv.${afterLevel}　${formatSoulTraitEffect(selected,afterEffect)}`,true]]}/>
            {!unlocked?<p className="mh-win-note warn" style={JA_WRAP_STYLE}>{jaWrap('Lv500到達＋魂格進化Ⅰで強化操作が解放されます')}</p>:selected.id==='coordination'?null:<>
              <PlateRow>
                <PlateButton thin data-soul-trait-minus-one disabled={draft<=0} onClick={()=>addDraft(-1)}>-1</PlateButton>
                <PlateButton thin data-soul-trait-plus-one disabled={draft>=maxUpgrade} onClick={()=>addDraft(1)}>+1</PlateButton>
                <PlateButton thin data-soul-trait-plus-five disabled={draft>=maxUpgrade} onClick={()=>addDraft(5)}>+5</PlateButton>
                <PlateButton thin data-soul-trait-max disabled={maxUpgrade<=0} onClick={()=>setSoulTraitDraftLevels(maxUpgrade)}>MAX</PlateButton>
              </PlateRow>
              {/* 段階は直接打ち込める(2026-11-07 社長「数値が絡む項目は基本直接入力できるように」)。強化できる段階を超えたらそこへ合わせる */}
              <div data-soul-trait-draft-input className="my-2 flex items-center justify-center gap-1.5 text-[11px] font-black text-sky-200">今回 +<CountInput value={draft} min={0} max={maxUpgrade} onChange={n=>setSoulTraitDraftLevels(n)} unit="段階" label="上げる段階" className="w-20"/>段階</div>
            </>}
            </div>
            <div>
            <WinRows rows={[['1段階の効果',formatSoulTraitEffect(selected,selected.effectPerLevel)],['1段階の必要P',`${selected.costPerLevel}P`],['消費魂格P',`${draftCost}P`],['強化後の未使用P',`${Math.max(0,available-draftCost)}P`]]}/>
            {partyPreviewRows.length>0&&<div data-soul-trait-before-after className="mh-win-rows py-2">
              <div className="text-[11px] font-black text-emerald-200 mb-1">現在編成の実戦値プレビュー</div>
              <div className="space-y-1">{partyPreviewRows.map(row=><div key={row.label} className="flex items-center justify-between gap-2 text-[11px] font-black"><span className="text-slate-400">{row.label}</span><span><b className="text-slate-300">{row.format(row.before)}</b><span className="mx-1 text-slate-400">→</span><b className="text-emerald-300">{row.format(row.after)}</b></span></div>)}</div>
            </div>}
            </div>
          </div>
        </ModalSheet>}

        {soulCrystalOpen&&<ModalSheet title={<>魂格の結晶を使う<small className="mh-gd-count">{masu.name}</small></>} label="魂格の結晶を使う確認" zIndex={32100} dataProps={{'data-soul-crystal-sheet':''}}
          footer={<ModalSheetButton back disabled={soulTraitProcessingRef.current} onClick={()=>setSoulCrystalOpen(false)}>キャンセル</ModalSheetButton>}>
          <div className="space-y-3">
            <div className="flex items-center gap-3"><span className="shrink-0 text-3xl">{homeRefreshOn()?<RefreshMbSeal id="gem"/>:SOUL_CRYSTAL_ITEM.emoji}</span><p className="mh-win-note" style={JA_WRAP_STYLE}>{winWords('結晶1個につき、','魂格Pが +1 されます。')}<br/>{winWords('使った結晶は、','もとに戻せません。')}</p></div>
            <WinRows rows={[['いまの総獲得 魂格P',`${earned}P`],['結晶の所持',`${crystalHave}個`,true]]}/>
            <PlateRow cols="repeat(auto-fit,minmax(170px,1fr))" style={{gridAutoFlow:'row'}}>
              <PlateButton thin data-soul-crystal-use-1 disabled={soulTraitProcessingRef.current||crystalHave<1} onClick={()=>commitSoulCrystalUse(masu.id,1)}>1個使う(+1P)</PlateButton>
              {crystalHave>=10&&<PlateButton thin data-soul-crystal-use-10 disabled={soulTraitProcessingRef.current} onClick={()=>commitSoulCrystalUse(masu.id,10)}>10個使う(+10P)</PlateButton>}
              {crystalHave>1&&<PlateButton thin data-soul-crystal-use-all disabled={soulTraitProcessingRef.current} onClick={()=>commitSoulCrystalUse(masu.id,crystalHave)}>全部使う(+{crystalHave}P)</PlateButton>}
            </PlateRow>
          </div>
        </ModalSheet>}

        {soulTraitRespecOpen&&<ModalSheet title={<>魂格特性を全リセット<small className="mh-gd-count">{masu.name}</small></>} label="魂格特性の全リセット確認" zIndex={32100} dataProps={{'data-soul-trait-respec-sheet':''}}
          footer={<><ModalSheetButton back disabled={soulTraitProcessingRef.current} onClick={()=>setSoulTraitRespecOpen(false)}>キャンセル</ModalSheetButton><ModalSheetButton kind="danger" data-soul-trait-respec-confirm disabled={soulTraitProcessingRef.current} onClick={()=>commitSoulTraitRespec(masu.id)}>再編する</ModalSheetButton></>}>
          <div className="space-y-3">
            <p className="mh-win-note" style={JA_WRAP_STYLE}>{spent>0?winWords(<>使った魂格P <b className="text-amber-300">{spent}P</b> が、</>,'すべて未使用に戻ります。'):winWords('魂格特性には、','まだ振っていません。')}<br/>{winWords('魂格段階・Lv・最高初到達Lvは、','変わりません。')}</p>
            {/* 結晶で増やしたぶんは結晶として持ち物へ戻る(2026-10-21 社長「結晶で使った分は結晶にもどる仕様にしたい」)。0個のときは出さない */}
            {bonusPoints>0&&<p data-soul-trait-respec-crystal={bonusPoints} className="mh-win-note warn" style={JA_WRAP_STYLE}>魂格の結晶 <b>{bonusPoints}個</b> が持ち物に戻ります。結晶で増やした魂格P {bonusPoints}P はこのモンスターから無くなり、戻った結晶はほかのマスモンにも使えます。</p>}
            <WinRows rows={[['魂格再編の書',`${scrollHave} → ${Math.max(0,scrollHave-1)}冊`],bonusPoints>0&&['魂格の結晶',`${crystalHave} → ${crystalHave+bonusPoints}個`],bonusPoints>0&&['獲得済みの魂格P',`${earned} → ${Math.max(0,earned-bonusPoints)}P`]]}/>
          </div>
        </ModalSheet>}
      </div>;
    
}
