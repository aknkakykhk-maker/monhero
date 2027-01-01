// ==== 画面: 神殿の再生と寄付 ====
//
// MonsterHeroGame から切り出した11本目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-9)。
// MASU_REGENERATION / MASU_REGENERATION_DETAIL / MASU_DONATION と、
// 寄付の「最終確認」「結果」——同じ gameState にぶら下がる兄弟ブロック——をまとめて置いた。
//
// 【この画面ならではの注意】
// ・保存は一切していない。ダイヤ・所持個体の更新は MonsterHeroGame 側の
//   executeMasuRegeneration / executeMasuDonation が担うので、props で受けて呼ぶだけ
// ・二重実行を止める regenerationProcessing / donationProcessing は真偽値で受け取る
//   (元は ref ではなく state なので、そのまま渡してよい)
// ・寄付の確認と結果は gameState='MASU_DONATION' の中の出し分けなので、
//   条件(donationConfirmOpen / donationResult)は呼び出し側に残してある
// ・この画面にタイマーは無い(演出の停止は本体の execute* の中にある)

function MasuRegenerationScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, onBackToTemple, onSelectBase, renderMonsterCardBody,
  unlockedMonsterIds,
}) {
// 2026-12-06 r1206-003 社長「中に入った画面はまだしょぼい表示なんだね」(写真: 紺の札に小さな丸い絵が並ぶだけ):
// 神殿の絵の帯を上に置き、札は入口と同じ石の札(PlaceCard)にして、モンスターを全身で大きく出す。
// 「タップすると…」の説明は消し(札を押せば分かる)、見出しの右に数だけ。押した先・並び・総合力の値は前と同じ
const unlocked=Object.values(ALL_PLAYER_MONSTERS).filter(m=>unlockedMonsterIds.includes(m.id));
return <div data-mh-screen className={SCREEN_SHELL_CLASS}>
  <ScreenHead title="ベースモンを選ぶ" accent="text-violet-300" onBack={onBackToTemple} backLabel="神殿へ戻る" right={unlocked.length?<span className="text-[11px] font-black text-slate-300">{unlocked.length}体</span>:null}/>
  <TempleBand/>
  <div className={`w-full max-w-md mx-auto ${SCREEN_LIST_CLASS}`}>{unlocked.length===0?<ScreenEmpty emoji="🥚" lines={['再生できるベースモンがいません。','モンスターを手に入れると選べるようになります。']}/>:<div className="grid grid-cols-3 gap-2 pb-3">{unlocked.map(base=><PlaceCard key={base.id} tone="stone" onClick={()=>onSelectBase(base.id)} aria-label={`${base.name}の再生詳細を見る`} data-regen-base={base.id} art={base.imgUrl||base.iconUrl?<img src={base.imgUrl||base.iconUrl} style={monsterArtStyle(base.imgUrl||base.iconUrl)} alt="" draggable={false} decoding="async"/>:<span className="flex h-full items-center justify-center text-3xl">{base.emoji}</span>} label={base.name} sub={<>総合力 <b>{monsterPowerOf(base).toLocaleString()}</b></>}/>)}</div>}</div>
</div>;
}

function MasuRegenerationDetailScreen({
  executeMasuRegeneration, gold, onBackToBaseSelect, regenerationProcessing, regenerationSelectedId,
  regenerationUsed, renderDetailSectionLabel, renderMonsterDetailInfo,
}) {
// 2026-12-06 r1206-003 社長「中に入った画面はまだしょぼい表示なんだね」: 128px の小さな絵と見出しの名前だけだったのを、
// 神殿の絵の上にモンスターを全身で大きく立たせ(主役)、名前は絵の下の石の札に。費用は石の札1行・決めるボタンは金の板。
// 押した先(executeMasuRegeneration)・費用の値・性能の表(renderMonsterDetailInfo)は前と同じ
const cost=regenerationUsed?REGENERATION_COST:0;const selectedBase=regenerationSelectedId?ALL_PLAYER_MONSTERS[regenerationSelectedId]:null;if(!selectedBase)return null;
return <div data-mh-screen className={SCREEN_SHELL_CLASS}>
  <ScreenHead title="再生詳細" accent="text-violet-300" onBack={onBackToBaseSelect} backLabel="ベースモン選択へ戻る" disabled={regenerationProcessing}/>
  <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-3`}>
    <PlaceHero src={TEMPLE_ALTAR_SRC} pos="50% 70%" className="stage w-full max-w-md mx-auto" data-temple-hero>
      <img className="mhp-hero-mon" src={selectedBase.imgUrl||selectedBase.iconUrl} style={monsterArtStyle(selectedBase.imgUrl||selectedBase.iconUrl)} alt={selectedBase.name} draggable={false}/>
      <div className="mhp-hero-plate"><b>{selectedBase.name}</b></div>
    </PlaceHero>
    <section className="space-y-2" aria-label={`${selectedBase.name}の基礎性能`}>{renderDetailSectionLabel('ベースモンの性能', '再生前の正式な基礎値です')}{renderMonsterDetailInfo(selectedBase)}</section>
  </div>
  <div className={`${SCREEN_FOOTER_CLASS} w-full max-w-md mx-auto space-y-2`}>
    <section data-quick-avoid className="mhp-plate-row" aria-label="再生に必要な情報"><span>必要ダイヤ <b className={gold>=cost?'':'is-short'}>{cost===0?'初回無料':cost.toLocaleString()}</b></span><span>所持 <Gem size={12} aria-hidden="true"/><b>{gold.toLocaleString()}</b></span></section>
    <PlateButton wide disabled={gold<cost||regenerationProcessing} onClick={executeMasuRegeneration} className="w-full">{regenerationProcessing?'再生中…':gold<cost?'ダイヤが不足しています':`${selectedBase.name}を再生する`}</PlateButton>
  </div>
</div>;
}

function MasuDonationScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, donationError, donationProcessing, donationSelectedIds,
  donationSortDir, donationSortKey, draftMonsterRoster, gold, masuMons,
  monsterRosterIds, onLeaveDonation, renderMonsterCardBody, setDonationConfirmOpen, setDonationError,
  setDonationSelectedIds, setDonationSortDir, setDonationSortKey, unlockedMonsterIds, lockedMasuIds=[],
}) {

      const options=[{key:'bondXp',label:'絆経験値'},{key:'bond',label:'絆レベル'},{key:'power',label:'総合力'},{key:'name',label:'名前'},{key:'lineage',label:'血統'},{key:'newest',label:'新しい順'},{key:'active',label:'編成中'}];
      const donationArgs={masuMons, gold, monsterRosterIds, draftMonsterRoster, unlockedMonsterIds, validBaseIds:Object.keys(ALL_PLAYER_MONSTERS), requiredCount:STARTER_MONSTER_IDS.length, lockedIds:lockedMasuIds};
      const selectedSet=new Set(donationSelectedIds.map(String));
      const selectedResult=donationSelectedIds.length?buildMasuDonations({...donationArgs,targetIds:donationSelectedIds}):null;
      const selectedDiamonds=selectedResult?.ok?selectedResult.diamonds:donationSelectedIds.reduce((sum,id)=>sum+donationDiamondValue(masuMons.find(m=>String(m.id)===String(id))?.bondXp),0);
      const selectedPsyche=selectedResult?.ok?selectedResult.psyche:donationSelectedIds.reduce((sum,id)=>{const m=masuMons.find(x=>String(x.id)===String(id));return sum+(m?donationPsycheValue(m):0);},0);
      const sorted=sortDonationMasuMons(masuMons,donationSortKey,donationSortDir,monsterRosterIds);
      return <div data-mh-screen className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="寄付" accent="text-violet-300" onBack={onLeaveDonation} backLabel="神殿へ戻る" disabled={donationProcessing}/>
        {/* 寄付の台詞(donation)は用意してあったのに、画面に吹き出しが無かった(2026-10-27) */}
        <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="donation" compact collapseKey="temple:donation"/></div>
        {/* 2026-12-06 r1206-003: 紫の枠の2行の説明を、神殿の絵の帯の石の札(1行)にした */}
        <TempleBand plate={<span>もらえる<Gem size={12} aria-hidden="true"/>ダイヤ = 絆経験値の累計</span>}/>
        {/* 並べ替えは合体と同じ「並べ替え＋横に流れるボタン」の形にそろえる(2026-10-05。7つを4列に詰めて総合力だけ2列ぶんの幅だった)。
            右端のぼかしと末尾の余白は合体と同じ(2026-10-27・320で続きがあると気づけなかった) */}
        {/* 横に送る札の列にも mh-scroll が付くので、画面の直下に置くと横持ちの2列の仕組み(index.html の [data-mh-screen]:has(> .mh-scroll))が
            一覧と取り違えて右の列の全高へ置き、一覧のカードと重なっていた(2026-10-27 ジン部長の見回り)。ひと包みして直下から外す */}
        <div className="shrink-0"><div className="flex items-center gap-1.5 mb-2 shrink-0 overflow-x-auto mh-scroll pb-0.5" role="group" aria-label="寄付一覧の並べ替え" style={{WebkitMaskImage:'linear-gradient(to right,#000 calc(100% - 18px),transparent)',maskImage:'linear-gradient(to right,#000 calc(100% - 18px),transparent)'}}><span className="shrink-0 text-[10px] font-black text-slate-400">並べ替え</span>{options.map(o=>{const active=donationSortKey===o.key;const direction=donationSortDir==='asc'?'低い順':'高い順';const activeLabel=o.key==='power'?`${o.label}：${direction}`:`${o.label}${donationSortDir==='asc'?' ▲':' ▼'}`;return <button key={o.key} onClick={()=>{if(active)setDonationSortDir(d=>d==='asc'?'desc':'asc');else{setDonationSortKey(o.key);setDonationSortDir(o.key==='name'||o.key==='lineage'?'asc':'desc');}}} aria-pressed={active} aria-label={o.key==='power'?(active?`総合力を${direction}で表示中。押すと${donationSortDir==='asc'?'高い順':'低い順'}に変更`:'総合力を高い順に並べ替え'):undefined} className={`shrink-0 min-h-[44px] px-3 max-[359px]:px-2 rounded-xl text-[11px] leading-tight font-black border whitespace-nowrap active:scale-95 ${active?'border-amber-300/70 bg-amber-500/25 text-amber-100':'bg-slate-900 border-white/10 text-slate-300'}`}>{active?activeLabel:o.label}</button>})}<span aria-hidden="true" className="shrink-0 w-3"/></div></div>
        {donationError&&<div className="shrink-0 mb-2 rounded-xl border border-amber-500/60 bg-amber-950/40 p-2 text-[10px] font-bold text-amber-200"><AlertCircle size={12} className="inline mr-1"/>{donationError}</div>}
        <div className={SCREEN_LIST_CLASS}>
          {masuMons.length===0?<ScreenEmpty emoji="💎" lines={['まだマスモンがいません。','勇者モンでランを終えると登録できます。']}/>:<div className="grid grid-cols-3 gap-1.5 pb-3">{sorted.map(masu=>{const base=ALL_PLAYER_MONSTERS[masu.baseId];if(!base)return null;const diamonds=donationDiamondValue(masu.bondXp);const lvl=masuBondLevelInfo(masu);const active=monsterRosterIds.includes(`masu:${masu.id}`);const selected=selectedSet.has(String(masu.id));const trial=selected?{ok:true}:buildMasuDonations({...donationArgs,targetIds:[...donationSelectedIds,masu.id]});const canSelect=trial.ok;return <button key={masu.id} disabled={donationProcessing||(!selected&&!canSelect)} aria-pressed={selected} onClick={()=>{setDonationError('');setDonationSelectedIds(ids=>selected?ids.filter(id=>String(id)!==String(masu.id)):[...ids,masu.id]);}} style={MONSTER_CARD_STYLE} className={`${MONSTER_CARD_CLASS} ${TEMPLE_CARD_CLASS} disabled:opacity-35 ${homeRefreshOn()?'mh-mb-card is-temple':''}`}>
            {renderMonsterCardBody({masu,base,
              badge:<>{active&&<span className="absolute -top-1 -left-1 z-10 rounded-full bg-pink-600/95 px-1 text-[10px] font-black leading-4 text-white">編成中</span>}{selected&&<span className="absolute -top-1 -right-1 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 font-black text-slate-950"><TickMark/></span>}</>,
              sub:<span className="flex items-center gap-0.5 text-[10px] font-black text-amber-300"><Gem size={8}/>{diamonds.toLocaleString()}</span>,
              status:!canSelect&&!selected?(isMasuLocked(lockedMasuIds,masu.id)?<span className="text-[10px] font-black leading-tight text-amber-200">🔒 お気に入り</span>:<span className="text-[10px] font-black leading-tight text-red-300">編成を維持できません</span>):null})}
          </button>})}</div>}
        </div>
        {/* 札の欄を広く取れるよう、選択数・合計とボタンを1段にまとめる(前は2段。2026-10-27 社長「狭くて見づらい」) */}<div data-donation-footer className="shrink-0 mt-2 flex items-center gap-2 rounded-2xl border border-white/10 bg-slate-950 px-3 py-2"><div className="min-w-0 flex-1 flex flex-col gap-0.5 text-[10px] font-black leading-tight"><span className="text-violet-200">選択数：<b className="text-white text-sm">{donationSelectedIds.length}体</b></span><span className="text-amber-300">合計 <Gem size={11} className="inline"/> {selectedDiamonds.toLocaleString()} ・ <span aria-label="虹のプシュケー">🌈</span>×{selectedPsyche}</span></div><PlateButton disabled={!donationSelectedIds.length||donationProcessing||!selectedResult?.ok} onClick={()=>setDonationConfirmOpen(true)} className="shrink-0">寄付する ▶</PlateButton></div>
      </div>;
    
}

function MasuDonationConfirm({
  donationProcessing, donationSelectedIds, draftMonsterRoster, executeMasuDonation, gold,
  masuMons, monsterRosterIds, setDonationConfirmOpen, unlockedMonsterIds,
}) {
const selected=donationSelectedIds.map(id=>masuMons.find(m=>String(m.id)===String(id))).filter(Boolean);const result=buildMasuDonations({masuMons,targetIds:donationSelectedIds,gold,monsterRosterIds,draftMonsterRoster,unlockedMonsterIds,validBaseIds:Object.keys(ALL_PLAYER_MONSTERS),requiredCount:STARTER_MONSTER_IDS.length});if(!result.ok)return null;
  const close=donationProcessing?null:()=>setDonationConfirmOpen(false);
  return <ModalSheet title="寄付の最終確認" onClose={close} zIndex={32000}
    footer={<><ModalSheetButton back onClick={()=>setDonationConfirmOpen(false)} disabled={donationProcessing}>戻る</ModalSheetButton><ModalSheetButton kind="danger" onClick={executeMasuDonation} disabled={donationProcessing}>{donationProcessing?'処理中…':`${selected.length}体を寄付`}</ModalSheetButton></>}>
    <div className="space-y-3">
      <div className="flex justify-center -space-x-2">{selected.slice(0,5).map(m=>{const base=ALL_PLAYER_MONSTERS[m.baseId];return <div key={m.id} className="h-14 w-14 overflow-hidden rounded-xl border-2 border-amber-400 bg-black/50"><DyedMonsterImage artRoom={1} baseId={m.baseId} src={masuDisplayImageUrl(base)} alt={m.name} masuColors={getMasuColors(m)} className="h-full w-full object-contain"/></div>})}{selected.length>5&&<span className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-amber-400 bg-black/70 text-[16px] font-black">+{selected.length-5}</span>}</div>
      <WinRows rows={[['選択数',`${selected.length}体`],['獲得ダイヤ合計',result.diamonds.toLocaleString(),true],['虹のプシュケー合計',`×${result.psyche}`,true],['寄付後の所持ダイヤ',result.nextGold.toLocaleString()]]}/>
      <p className="mh-win-note warn" style={JA_WRAP_STYLE}>{winWords('選んだマスモンは、','全ていなくなります。','この操作は取り消せません。')}</p>
    </div>
  </ModalSheet>;
}

function MasuDonationResult({
  donationResult, setDonationResult,
}) {
  return <ModalSheet title="寄付完了" zIndex={32100} footer={<ModalSheetButton back onClick={()=>setDonationResult(null)}>一覧へ戻る</ModalSheetButton>}>
    <p className="mh-win-note mb-3 text-center" style={JA_WRAP_STYLE}>{donationResult.count===1?`${donationResult.name}を寄付しました`:`${donationResult.count}体をまとめて寄付しました`}</p>
    <WinRows rows={[['もらったダイヤ',`+${donationResult.diamonds.toLocaleString()}`,true],['もらった虹のプシュケー',`×${donationResult.psyche}`,true],['所持ダイヤ',donationResult.gold.toLocaleString()]]}/>
  </ModalSheet>;
}
