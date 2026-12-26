// ==== 画面: 神殿の限界突破・転生・超越・魂格進化と、その演出 ====
//
// MonsterHeroGame から切り出した12本目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-9)。
// 4つの画面に加えて、gameState に紐づかない兄弟ブロック——再生の結果・レベル上限の補償告知・
// 継承固有技の補償告知・各種の演出——も一緒に置いた。
// **画面だけ移して演出を置き去りにすると、演出が元の場所に取り残される。**
//
// 【この画面ならではの注意】
// ・保存は一切していない。個体・ダイヤ・アイテムの更新は MonsterHeroGame 側の
//   executeMasuRebirth / executeMasuReincarnation / executeMasuTranscendence /
//   executeMasuSoulRank が担うので、props で受けて呼ぶだけ
// ・二重実行を止める *ProcessingRef は ref のままだと画面が本体の中身を持つので、
//   真偽値にして渡す(描画のたびに読む今の作りと同じ挙動)
// ・レベル上限の補償告知だけは storeSet('mh_masu_level_cap_compensation_notice_seen_v1', …) を
//   直接呼ぶ。**保存キーの名前は絶対に変えない**(CLAUDE.md ⑦)。
//   呼び出しごと props で受け取り、中身は本体に残す
// ・演出を消すタイマーは本体の execute* の中にあるので、ここには無い

function MasuRebirthScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, buildUnifiedMonsterEntries, executeMasuBreakthrough, getRebirthSkillChoices,
  gold, masuMons, monsterDisplayFlags, monsterEntryMatchesDisplayFlags, monsterEntryMatchesLineage,
  monsterRosterIds, onBackToTemple, ownedItems, rebirthError, rebirthProcessingRef,
  rebirthSelectedId, rebirthSkillKey, renderMonsterCardBody, renderMonsterSortFilterBar, renderScreenNote,
  setRebirthSelectedId, setRebirthSkillKey, sortMonsterEntries,
}) {

      const selected=masuMons.find(m=>String(m.id)===String(rebirthSelectedId));
      if (!selected) { const entries=sortMonsterEntries(buildUnifiedMonsterEntries([],masuMons,monsterRosterIds)).filter(e=>e.type==='masu'&&monsterEntryMatchesDisplayFlags(e,monsterDisplayFlags)&&monsterEntryMatchesLineage(e)); return <div data-mh-screen className={SCREEN_SHELL_CLASS}><ScreenHead title="限界突破" accent="text-violet-300" onBack={onBackToTemple} backLabel="神殿へ戻る"/><div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="rebirth" compact collapseKey="temple:rebirth"/></div><TempleBand plate={<span><span aria-hidden="true">🌈</span>虹のプシュケー 所持 <b>{ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID).toLocaleString()}</b></span>}/>{renderScreenNote('rebirth','虹のプシュケーで上限を伸ばす',[`30凸までは上限+${BREAKTHROUGH_LEVEL_CAP_GAIN}。31〜35凸はLv.200・230・270・330・400へ上がり、金★が虹★へ1個ずつ置き換わります。`,'虹★4で解放されるLv270→330は強化P×2、虹★5で解放されるLv330→400は×3です。',`必要な虹のプシュケーは1回目${BREAKTHROUGH_ITEM_BASE}個、以降1回ごとに+${BREAKTHROUGH_ITEM_STEP}個。チャレンジ／クイックをクリアするともらえます。`])}{renderMonsterSortFilterBar({singleType:true})}<div className={SCREEN_LIST_CLASS}>{entries.length===0?<ScreenEmpty emoji="🌈" lines={masuMons.length===0?['まだマスモンがいません。','勇者モンでランを終えると登録できます。']:['表示できるマスモンがいません。','並べ替え・絞り込みの設定を見直してください。']}/>:<div className="grid grid-cols-3 gap-2 pb-3">{entries.map(({masu})=>{const base=ALL_PLAYER_MONSTERS[masu.baseId];if(!base)return null;const lvl=masuBondLevelInfo(masu);const cap=normalizeMasuProgression(masu).levelCap;const need=breakthroughItemCost(normalizeMasuProgression(masu).rebirthCount+1);const enoughPsyche=ownedItemCount(ownedItems,BREAKTHROUGH_ITEM_ID)>=need;const can=lvl.level===cap&&cap<MAX_MASU_LEVEL_CAP&&enoughPsyche;
// 押せない子は、何が足りないかをカードに出す(2026-10-05。薄くなるだけで理由が分からなかった)
const why=cap>=MAX_MASU_LEVEL_CAP?'最大まで突破済み':lvl.level<cap?`あとLv.${cap-lvl.level}で突破`:!enoughPsyche?`🌈あと${(need-ownedItemCount(ownedItems,BREAKTHROUGH_ITEM_ID)).toLocaleString()}個`:'';return <button key={masu.id} disabled={!can} data-breakthrough-why={why||undefined} onClick={()=>{setRebirthSelectedId(masu.id);setRebirthSkillKey(null);}} style={MONSTER_CARD_STYLE} className={`${MONSTER_CARD_CLASS} ${templeMonCard()} disabled:opacity-60`}>{renderMonsterCardBody({masu,base,status:<span className="block text-center leading-tight"><span className={`text-[10px] font-black ${enoughPsyche?'text-fuchsia-300':'text-red-400'}`}>🌈{need}</span>{!can&&why&&<small className="block text-[10px] font-bold text-slate-300">{why}</small>}{can&&<small className="block text-[10px] font-black text-emerald-300">突破できます</small>}</span>})}</button>})}</div>}</div></div>; }
      const normalized=normalizeMasuProgression(selected), base=ALL_PLAYER_MONSTERS[selected.baseId], lvl=masuBondLevelInfo(selected), cost=masuRebirthCost(lvl.level), skills=getRebirthSkillChoices(selected);
      // 2026-12-06 r1206-003: 紺の札に丸い顔 + 黒い枠3つ(費用の式・プシュケーの式)を、神殿の絵の帯にモンスターを立たせる形へ。
      // 費用は下の石の札1行(必要と所持)・決めるボタンは金の板。押した先・値・disabled の条件は前と同じ
      const nextCount=normalized.rebirthCount+1, nextCap=normalized.rebirthCount>=BREAKTHROUGH_MAX_COUNT?breakthroughLevelCap(nextCount):normalized.levelCap+BREAKTHROUGH_LEVEL_CAP_GAIN;
      const psycheNeed=breakthroughItemCost(nextCount), psycheHave=ownedItemCount(ownedItems,BREAKTHROUGH_ITEM_ID);
      const choiceClass=(on)=>`${TEMPLE_CARD_CLASS} w-full min-h-[44px] rounded-xl p-3 text-left active:translate-y-px disabled:opacity-30 ${on?'is-on border-2':'border'}`;
      return <div data-mh-screen className={SCREEN_SHELL_CLASS}><ScreenHead title="固有技を選ぶ" accent="text-violet-300" onBack={()=>setRebirthSelectedId(null)} backLabel="限界突破の一覧へ戻る" disabled={rebirthProcessingRef.current}/>
<div className={`${SCREEN_LIST_CLASS} space-y-2 pb-3`}>
<TempleStage tall mon={<DyedMonsterImage baseId={selected.baseId} src={base?.imgUrl||base?.iconUrl} alt={selected.name} masuColors={getMasuColors(selected)}/>}
  plate={<><span><b>{selected.name}</b></span><span>Lv.{lvl.level} ・ 上限Lv.{normalized.levelCap} → <b>{nextCap}</b></span><span>強化ポイント <b>+{normalized.rebirthCount===0?BREAKTHROUGH_FIRST_POINTS:BREAKTHROUGH_POINTS}</b>{nextCount>=34?` ・ LvUP強化ポイント×${levelUpPointMultiplier(nextCount)}`:''}</span></>}/>
<ScreenLead>上げる固有技を1つ選ぶ(最大Lv.{MAX_UNIQUE_SKILL_LEVEL})</ScreenLead>
{skills.map(skill=><button key={skill.key} disabled={skill.level>=MAX_UNIQUE_SKILL_LEVEL} onClick={()=>setRebirthSkillKey(skill.key)} aria-pressed={rebirthSkillKey===skill.key} className={choiceClass(rebirthSkillKey===skill.key)}><div className="font-black text-[13px]">{skill.name}</div><div className="text-[11px] font-bold text-amber-300">Lv.{skill.level} → Lv.{Math.min(MAX_UNIQUE_SKILL_LEVEL,skill.level+1)}</div></button>)}
{/* 固有技を上げずに突破する道。全部の技が最大まで育っていても限界突破できるようにするためのもの。
残したぶんはマスモンの詳細からいつでも使える */}
<button onClick={()=>setRebirthSkillKey('')} aria-pressed={rebirthSkillKey===''} className={choiceClass(rebirthSkillKey==='')}><div className="font-black text-[13px]">あとで決める（ポイントとして残す）</div><div className="text-[11px] font-bold text-amber-300">固有技ポイント +1（いまの所持 {normalized.uniqueSkillPoints}）</div><div className="text-[10px] font-bold text-slate-400 mt-1">保留したポイントはマスモン詳細の「固有技強化」から使用できます</div></button></div>{rebirthError&&<div className="shrink-0 text-red-300 text-[11px] my-2">{rebirthError}</div>}
<div className={`${SCREEN_FOOTER_CLASS} space-y-2`}><section data-quick-avoid className="mhp-plate-row" aria-label="限界突破に必要な物"><span>必要 <Gem size={12} aria-hidden="true"/><b className={gold>=cost?'':'is-short'}>{cost.toLocaleString()}</b> <span aria-hidden="true">🌈</span><b aria-label={`必要な虹のプシュケー ${psycheNeed}`} className={psycheHave>=psycheNeed?'':'is-short'}>{psycheNeed.toLocaleString()}</b></span><span>所持 <Gem size={12} aria-hidden="true"/><b>{gold.toLocaleString()}</b> <span aria-hidden="true">🌈</span><b>{psycheHave.toLocaleString()}</b></span></section>
<p className="text-center text-[10px] font-bold text-slate-400">ダイヤ =（絆Lv.{lvl.level}）× {REBIRTH_COST_PER_LEVEL}</p>
<PlateButton wide disabled={rebirthSkillKey==null||gold<cost||ownedItemCount(ownedItems,BREAKTHROUGH_ITEM_ID)<breakthroughItemCost(nextCount)||rebirthProcessingRef.current} onClick={executeMasuBreakthrough} className="w-full">{gold<cost?'ダイヤが足りません':psycheHave<psycheNeed?'虹のプシュケーが足りません':rebirthSkillKey==null?'固有技を選んでください':'限界突破する'}</PlateButton></div></div>;
    
}

function MasuReincarnateScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, buildUnifiedMonsterEntries, executeMasuReincarnation, getRebirthSkillChoices,
  gold, masuMons, monsterDisplayFlags, monsterEntryMatchesDisplayFlags, monsterEntryMatchesLineage,
  monsterRosterIds, onBackToTemple, reincarnateError, reincarnateProcessingRef, reincarnateSelectedId,
  reincarnateSkillKey, renderMonsterCardBody, renderMonsterSortFilterBar, renderScreenNote, setReincarnateError,
  setReincarnateSelectedId, setReincarnateSkillKey, sortMonsterEntries, rebirthLockedMasuIds=[],
  reincarnateTimes=1, setReincarnateTimes=()=>{}, executeMasuReincarnationBulk=async()=>({ok:false}), favoriteMasuIds=[],
}) {

      // まとめて転生(2026-10-17 社長依頼「転生可能な各キャラにチェックボックス…すべて選択…まとめて転生」)。
      // 一覧の子に選ぶ印を付け、確認の窓で中身を見てから1回で転生する。カードを押したときの1体ずつの転生はそのまま。
      // 計算は buildMasuReincarnationMulti(=1体ずつの buildMasuReincarnation を順に呼ぶ)で、確認の窓と実行で同じものを使う
      const [bulkIds,setBulkIds]=React.useState([]);
      const [bulkConfirmOpen,setBulkConfirmOpen]=React.useState(false);
      const [bulkPending,setBulkPending]=React.useState(false);
      // 1体あたりの回数(2026-10-18)。数か 'max'(子ごとに続けられるいちばん多い回数)
      const [bulkTimes,setBulkTimes]=React.useState(1);
      const countGuard=useCountGuard(); // 回数の欄が空・0 のあいだは決めさせない(41-screen-ui.jsx)
      const selected=masuMons.find(m=>String(m.id)===String(reincarnateSelectedId));
      if (!selected) {
        const entries=sortMonsterEntries(buildUnifiedMonsterEntries([],masuMons,monsterRosterIds)).filter(e=>e.type==='masu'&&monsterEntryMatchesDisplayFlags(e,monsterDisplayFlags)&&monsterEntryMatchesLineage(e));
        const canReincarnate=(masu)=>masuBondLevelInfo(masu).level>=REINCARNATE_MIN_LEVEL&&!isMasuLocked(rebirthLockedMasuIds,masu.id);
        const inParty=(masu)=>(monsterRosterIds||[]).some(id=>String(id)===String(masu.id));
        const eligible=entries.map(e=>e.masu).filter(masu=>ALL_PLAYER_MONSTERS[masu.baseId]&&canReincarnate(masu));
        const eligibleIds=new Set(eligible.map(masu=>String(masu.id)));
        // 転生してLvが下がった子・ロックした子・絞り込みで隠れた子は、選んだままにしない
        const picked=bulkIds.filter(id=>eligibleIds.has(String(id)));
        const togglePick=(id)=>setBulkIds(prev=>prev.some(x=>String(x)===String(id))?prev.filter(x=>String(x)!==String(id)):[...prev.filter(x=>eligibleIds.has(String(x))),id]);
        // 「すべて選択」は編成中とお気に入り(🔒)の子を選ばない(転生は取り消せないので、守っている子は自分で選んだときだけ)
        const isFavorite=(masu)=>isMasuLocked(favoriteMasuIds,masu.id);
        const pickAll=()=>setBulkIds(eligible.filter(masu=>!inParty(masu)&&!isFavorite(masu)).map(masu=>masu.id));
        const preview=picked.length?buildMasuReincarnationMulti({masuMons,ids:picked,gold,lockedIds:rebirthLockedMasuIds,times:bulkTimes}):null;
        // 回数を増やせる上限は、選んだ子のうちいちばん多く続けられる子の回数(ダイヤも数える)
        const maxPreview=picked.length?buildMasuReincarnationMulti({masuMons,ids:picked,gold,lockedIds:rebirthLockedMasuIds,times:'max'}):null;
        const timesMax=Math.max(1,...(maxPreview?.done||[]).map(d=>d.count));
        const timesNum=bulkTimes==='max'?timesMax:Math.min(Math.max(1,bulkTimes),timesMax);
        const setTimes=(n)=>setBulkTimes(Math.min(timesMax,Math.max(1,n)));
        const busy=bulkPending||reincarnateProcessingRef.current;
        const confirmBulk=async()=>{
          if(busy||!preview?.ok) return;
          setBulkPending(true);
          try {
            const r=await executeMasuReincarnationBulk(picked,bulkTimes);
            if(r?.ok){ setBulkIds([]); setBulkConfirmOpen(false); }
          } finally { setBulkPending(false); }
        };
        return <div data-mh-screen className={SCREEN_SHELL_CLASS}><ScreenHead title="転生" accent="text-violet-300" onBack={onBackToTemple} backLabel="神殿へ戻る"/><div className="shrink-0 w-full max-w-md mx-auto mb-2">{/* 札の欄を広く取れるよう、吹き出しは右上の「たたむ」で顔と小さな札だけにできる(覚えるのは既存の mh_bubble_collapsed_v1 の中の印。2026-10-27 社長「助手のコメントのオンオフ」) */}<AssistantBubble scene="reincarnate" compact collapseKey="temple:reincarnate"/></div><TempleBand plate={<span><Gem size={12} aria-hidden="true"/>所持ダイヤ <b>{gold.toLocaleString()}</b></span>}/>{renderScreenNote('reincarnate',`絆Lv.${REINCARNATE_MIN_LEVEL}から、強化を振り直せます`,[`レベルが${REINCARNATE_LEVEL_DROP}下がる代わりに、振った強化を全て振り直せます。`,'限界突破の回数や★はそのまま残ります。','「全て選択」は編成中とお気に入りのモンスターを選びません。','左上の□で選ぶと、何体かをまとめて転生できます。1体あたりの回数と「最大」も選べます。'])}{renderMonsterSortFilterBar({singleType:true})}{/* 一覧と帯を1つの箱へ(低い横画面で、帯が左の列の下=画面の外へ出ていた。2026-12-22 総点検202) */}<div className={SCREEN_LIST_PANE_CLASS}><div className={SCREEN_LIST_CLASS}>{entries.length===0?<ScreenEmpty emoji="🔄" lines={masuMons.length===0?['まだマスモンがいません。','勇者モンでランを終えると登録できます。']:['表示できるマスモンがいません。','並べ替え・絞り込みの設定を見直してください。']}/>:<div className="grid grid-cols-3 gap-2 pb-3">{entries.map(({masu})=>{const base=ALL_PLAYER_MONSTERS[masu.baseId];if(!base)return null;const lvl=masuBondLevelInfo(masu);const locked=isMasuLocked(rebirthLockedMasuIds,masu.id);const can=lvl.level>=REINCARNATE_MIN_LEVEL&&!locked;const on=can&&picked.some(id=>String(id)===String(masu.id));return <div key={masu.id} className="relative" data-reincarnate-card={masu.id}><button disabled={!can} data-reincarnate-locked={locked?'1':undefined} onClick={()=>{setReincarnateSelectedId(masu.id);setReincarnateSkillKey(null);setReincarnateTimes(1);setReincarnateError('');}} style={MONSTER_CARD_STYLE} className={`${MONSTER_CARD_CLASS} w-full ${templeMonCard()} ${on?'is-on ring-2 ring-yellow-300/60':''} disabled:opacity-60`}>{renderMonsterCardBody({masu,base,status:locked?<span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/50 text-amber-100">🔁 転生ロック</span>:lvl.level<REINCARNATE_MIN_LEVEL?<span className="block text-center text-[10px] font-bold leading-tight text-slate-300">あとLv.{REINCARNATE_MIN_LEVEL-lvl.level}で転生</span>:<ReincarnateBadge count={masu.reincarnateCount} className="is-inline"/>})}</button>{can&&<button type="button" role="checkbox" aria-checked={on} aria-label={`${masu.name}をまとめて転生に選ぶ`} data-reincarnate-pick={masu.id} disabled={busy} onClick={()=>togglePick(masu.id)} className="absolute left-0 top-0 z-10 flex h-11 w-11 items-start justify-start p-1.5"><span aria-hidden="true" className={`flex h-6 w-6 items-center justify-center rounded-md border-2 text-[13px] font-black ${on?'border-violet-100 bg-violet-500 text-white':'border-white/70 bg-slate-950/80 text-transparent'}`}>✓</span></button>}</div>})}</div>}</div>
          {eligible.length>0&&<div className={SCREEN_FOOTER_CLASS} data-reincarnate-bulk-bar>
            <div data-reincarnate-bulk-times className="mb-2 flex items-center gap-1.5"><span className="shrink-0 text-[11px] font-black text-slate-300">{homeRefreshOn()?'1体の回数':'1体あたりの回数'}</span><button type="button" disabled={busy||bulkTimes!=='max'&&timesNum<=1} onClick={()=>setTimes(timesNum-1)} className="mh-button mh-button-secondary min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 font-black active:scale-95 disabled:opacity-30">−</button>{/* 回数は直接打ち込める(2026-10-20)。打つと「最大」から数の指定に変わる */}<CountInput value={timesNum} max={timesMax} onChange={(n)=>setBulkTimes(n)} onShort={countGuard.onShort} unit="回" label="1体あたりの回数" disabled={busy||!picked.length} className="w-14 shrink-0"/><button type="button" disabled={busy||bulkTimes!=='max'&&timesNum>=timesMax} onClick={()=>setTimes(timesNum+1)} className="mh-button mh-button-secondary min-h-[44px] min-w-[44px] rounded-xl bg-slate-800 font-black active:scale-95 disabled:opacity-30">＋</button><button type="button" disabled={busy} onClick={()=>setBulkTimes('max')} className={`mh-button mh-button-secondary min-h-[44px] flex-1 rounded-xl text-xs font-black active:scale-95 disabled:opacity-30 ${bulkTimes==='max'?'bg-violet-600 text-white':'bg-slate-800'}`}>最大{picked.length?`（${timesMax}回）`:''}</button></div>
            {/* 札の欄を広く取れるよう、「すべて選択・選択を外す・まとめて転生」を1段にまとめる(前は3段+注意書きで、375×667 では札が1段しか見えなかった。
                注意書きは上の説明の「詳しく」へ移した。2026-10-27 社長「狭くて見づらい」) */}
            <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] gap-1.5"><button type="button" disabled={busy} onClick={pickAll} className="mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 px-2.5 text-[11px] font-black active:scale-95 disabled:opacity-30">全て選択</button><button type="button" disabled={busy||picked.length===0} onClick={()=>setBulkIds([])} className="mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 px-2.5 text-[11px] font-black active:scale-95 disabled:opacity-30">選択を外す</button>
            <button type="button" data-reincarnate-bulk-open disabled={busy||picked.length===0} {...countGuard.press} onClick={countGuard.guard(()=>{setReincarnateError('');setBulkConfirmOpen(true);})} className="mh-button mh-button-primary w-full min-h-[44px] rounded-xl bg-violet-600 px-2 text-[12px] font-black leading-tight active:scale-[.98] disabled:opacity-30">{picked.length?`まとめて転生（${picked.length}体${preview?.ok&&preview.total>preview.count?`・計${preview.total}回`:''}）`:'□で選んで転生'}</button></div>
          </div>}
          </div>
          {bulkConfirmOpen&&picked.length>0&&<ModalFrame label="まとめて転生の確認" border="border-violet-400/70" onClose={busy?null:()=>setBulkConfirmOpen(false)}>
            <div data-reincarnate-bulk-confirm>
            <h3 className="text-center text-lg font-black text-violet-200">まとめて転生（{picked.length}体{preview?.ok?`・計${preview.total}回`:''}）</h3>
            <p className="mt-1 text-center text-[11px] font-bold text-slate-300">{bulkTimes==='max'?'それぞれ続けられるいちばん多い回数':`1体につき${timesNum}回まで`}転生します。転生は取り消せません。</p>
            <ul className="mt-3 max-h-[34vh] space-y-1.5 overflow-y-auto rounded-2xl border border-white/10 bg-black/30 p-2" data-reincarnate-bulk-list>{(preview?.done||[]).map(({id,count,cost,fromLevel,nextLevel,nextPoints})=>{const m=masuMons.find(x=>String(x.id)===String(id));return <li key={id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-900 px-2.5 py-2 text-[11px] font-black"><span className="min-w-0"><span className="block truncate text-white">{m?.name}{m&&inParty(m)&&<span className="ml-1 rounded-full border border-amber-300/50 bg-amber-500/20 px-1.5 text-[9px] text-amber-100">編成中</span>}{m&&isFavorite(m)&&<span className="ml-1 rounded-full border border-pink-300/50 bg-pink-500/20 px-1.5 text-[9px] text-pink-100">お気に入り</span>}</span><span className="block text-pink-300"><span data-reincarnate-bulk-count className="mr-1 rounded-md bg-violet-600/60 px-1 text-white">×{count}回</span>Lv.{fromLevel} → Lv.{nextLevel}</span></span><span className="shrink-0 text-right"><span className="block text-amber-300">強化P {nextPoints}</span><span className="flex items-center justify-end gap-0.5 text-slate-300"><Gem size={10}/>{cost.toLocaleString()}</span></span></li>;})}</ul>
            {preview?.stopReason&&<p className="mt-2 text-center text-[11px] font-black text-amber-300">{(masuMons.find(x=>String(x.id)===String(preview.stoppedId))||{}).name}{preview.outOfGold?'の途中でダイヤが足りなくなります':'から先は転生できません'}：{preview.stopReason}{preview.ok?`（そこまでの計${preview.total}回を転生します）`:''}</p>}
            {preview?.ok&&<div className="mt-3 space-y-1.5 rounded-2xl border border-white/10 bg-black/30 p-3 text-[12px] font-black">
              <div className="flex justify-between"><span className="text-slate-400">得られる物</span><span className="text-right text-amber-300">転生ぶんの強化ポイント +{REINCARNATE_POINTS}×{preview.total}回<br/>固有技ポイント +1×{preview.total}回</span></div>
              <div className="flex justify-between"><span className="text-slate-400">失う物</span><span className="text-right text-pink-300">Lv −{REINCARNATE_LEVEL_DROP}×{preview.total}回（1回ごと）<br/>次のLvまで貯めた経験値<br/>振った強化は白紙に戻る</span></div>
              <div className="flex justify-between text-base"><span className="text-slate-300">必要ダイヤ合計</span><span className="flex items-center gap-1 text-amber-300"><Gem size={14}/>{preview.cost.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">所持ダイヤ</span><span>{gold.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">転生後</span><span className="text-amber-300">残り{preview.nextGold.toLocaleString()}ダイヤ</span></div>
            </div>}
            <p className="mt-2 text-center text-[10px] font-bold text-slate-400">固有技は上げずに、固有技ポイントとして残します（「あとで決める」と同じ）。マスモン詳細の「固有技強化」から使えます。</p>
            {reincarnateError&&<p className="mt-2 text-center text-[11px] font-black text-red-300">{reincarnateError}</p>}
            <div className="mt-3 grid grid-cols-1 gap-2">
              <button type="button" disabled={busy||!preview?.ok} onClick={confirmBulk} className="mh-button mh-button-primary min-h-[52px] rounded-2xl bg-violet-600 font-black active:scale-[.98] disabled:opacity-30">{preview?.ok?`${preview.count}体を転生する`:'転生できません'}</button>
              <ModalCloseButton onClick={()=>setBulkConfirmOpen(false)} label="キャンセル" disabled={busy}/>
            </div>
            </div>
          </ModalFrame>}
        </div>;
      }
      const normalized=normalizeMasuProgression(selected), base=ALL_PLAYER_MONSTERS[selected.baseId], lvl=masuBondLevelInfo(selected), skills=getRebirthSkillChoices(selected);
      // まとめて転生: 回数ぶんを buildMasuReincarnationBatch で見積もる(実行と同じ計算)。回数の上限は「最後まで続けられる回数」
      const batchArgs={masu:selected,skillKey:reincarnateSkillKey||'',gold,lockedIds:rebirthLockedMasuIds};
      const lostXp=Math.max(0,Math.floor(Number(lvl.xpIntoLevel)||0)); // 転生すると消える、次のLvまで貯めた経験値
      const maxTimes=buildMasuReincarnationBatch({...batchArgs,count:REINCARNATE_BATCH_MAX}).count||1;
      const times=Math.min(Math.max(1,reincarnateTimes),maxTimes);
      const batch=buildMasuReincarnationBatch({...batchArgs,count:times});
      const cost=batch.ok?batch.cost:masuRebirthCost(lvl.level);
      const nextLevel=batch.ok?batch.nextLevel:Math.max(1, lvl.level-REINCARNATE_LEVEL_DROP);
      const nextPoints=batch.ok?batch.nextPoints:(nextLevel-1)+totalBreakthroughPoints(normalized.rebirthCount)+normalized.reincarnateBonusPoints+REINCARNATE_POINTS+normalized.inheritedReincarnateBonusPoints;
      // 2026-12-06 r1206-003: 紺の札に丸い顔 + 黒い枠(回数・費用の式)を、神殿の絵の帯にモンスターを立たせる形へ。回数の ± は薄い板・費用は下の石の札1行・決めるボタンは金の板。
      // 押した先・値・回数の決め方・disabled の条件は前と同じ
      // 回数の欄が空・0 のあいだは、0回ぶん(何も変わらない)として出す(社長 r1226-028)
      const quotedTimes=countGuard.short?0:times, quotedCost=countGuard.short?0:cost;
      const choiceClass=(on)=>`${TEMPLE_CARD_CLASS} w-full min-h-[44px] rounded-xl p-3 text-left active:translate-y-px disabled:opacity-30 ${on?'is-on border-2':'border'}`;
      return <div data-mh-screen data-mh-reincarnate-skill className={SCREEN_SHELL_CLASS}><ScreenHead title="固有技を選ぶ" accent="text-violet-300" onBack={()=>setReincarnateSelectedId(null)} backLabel="転生の一覧へ戻る" disabled={reincarnateProcessingRef.current}/>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-3`}>
        <TempleStage mon={<DyedMonsterImage baseId={selected.baseId} src={base?.imgUrl||base?.iconUrl} alt={selected.name} masuColors={getMasuColors(selected)}/>}
          plate={<><span><b>{selected.name}</b></span><span>Lv.{lvl.level} → <b>Lv.{countGuard.short?lvl.level:nextLevel}</b> ・ 上限{normalized.levelCap}のまま</span><span>振り直せる強化ポイント <b>{countGuard.short?'—':nextPoints}</b></span></>}/>
        <ScreenLead>振った強化は白紙に戻ります(うち今回の転生ぶん +{REINCARNATE_POINTS*quotedTimes})</ScreenLead>
        {lostXp>0&&<ScreenLead><span data-reincarnate-lost-xp className="text-pink-300">次のLvまで貯めた経験値 {lostXp.toLocaleString()} は消えます</span></ScreenLead>}
        <div data-reincarnate-times className={`${TEMPLE_CARD_CLASS} rounded-xl border p-3`}><div className="flex justify-between text-[11px] font-black"><span className="text-slate-300">転生する回数</span><span className="font-mono text-slate-300">最大 {maxTimes}回</span></div><div className="mt-2 grid grid-cols-5 items-center gap-1.5">{[['-10',-10],['-1',-1]].map(([l,d])=><PlateButton thin key={l} disabled={times<=1} onClick={()=>setReincarnateTimes(Math.max(1,times+d))} className="w-full min-w-0 px-0">{l}</PlateButton>)}<CountInput value={times} max={maxTimes} onChange={(n)=>setReincarnateTimes(n)} onShort={countGuard.onShort} unit="回" label="転生する回数" className="w-full"/>{[['+1',1],['+10',10]].map(([l,d])=><PlateButton thin key={l} disabled={times>=maxTimes} onClick={()=>setReincarnateTimes(Math.min(maxTimes,times+d))} className="w-full min-w-0 px-0">{l}</PlateButton>)}</div><PlateButton thin wide disabled={times>=maxTimes} onClick={()=>setReincarnateTimes(maxTimes)} className="mt-2 w-full">最大（{maxTimes}回）</PlateButton>{countGuard.note&&<div role="alert" className="mt-2 text-center text-[11px] font-black text-red-300">1回以上を入れてください</div>}{quotedTimes>1&&<div className="mt-2 text-[10px] font-bold text-slate-400">Lv.{lvl.level} → Lv.{nextLevel}（{times}回ぶんまとめて転生）。固有技は選んだものを毎回上げ、最大になったあとはポイントとして残します</div>}{batch.ok&&batch.stopReason&&<div className="mt-1 text-[10px] font-bold text-amber-300">{batch.stopReason}</div>}</div>
        <ScreenLead>上げる固有技を1つ選ぶ(最大Lv.{MAX_UNIQUE_SKILL_LEVEL})</ScreenLead>
        {skills.map(skill=>{const gain=reincarnateSkillGain(skill.level,quotedTimes);return <button key={skill.key} data-reincarnate-skill={skill.key} disabled={skill.level>=MAX_UNIQUE_SKILL_LEVEL} onClick={()=>setReincarnateSkillKey(skill.key)} aria-pressed={reincarnateSkillKey===skill.key} className={choiceClass(reincarnateSkillKey===skill.key)}><div className="font-black text-[13px]">{skill.name}</div><div className="text-[11px] font-bold text-amber-300">Lv.{skill.level} → Lv.{gain.level}{gain.kept>0&&skill.level<MAX_UNIQUE_SKILL_LEVEL?` ・ 固有技ポイント +${gain.kept}`:''}</div></button>;})}
        {/* 固有技を上げずに転生する道。全部の技が最大まで育っていても転生できるようにする */}
        <button onClick={()=>setReincarnateSkillKey('')} aria-pressed={reincarnateSkillKey===''} className={choiceClass(reincarnateSkillKey==='')}><div className="font-black text-[13px]">あとで決める（ポイントとして残す）</div><div className="text-[11px] font-bold text-amber-300">固有技ポイント +{quotedTimes}（いまの所持 {normalized.uniqueSkillPoints}）</div><div className="text-[10px] font-bold text-slate-400 mt-1">保留したポイントはマスモン詳細の「固有技強化」から使用できます</div></button></div>
        {reincarnateError&&<div className="shrink-0 text-red-300 text-[11px] my-2">{reincarnateError}</div>}
        <div className={`${SCREEN_FOOTER_CLASS} space-y-2`}><section data-quick-avoid className="mhp-plate-row" aria-label="転生に必要なダイヤ"><span><span className="font-bold">必要ダイヤ</span><Gem size={12} aria-hidden="true"/><b className={gold>=cost?'':'is-short'}>{quotedCost.toLocaleString()}</b>{quotedTimes>1?`（${times}回ぶん）`:''}</span><span><span className="font-bold">所持ダイヤ</span><Gem size={12} aria-hidden="true"/><b>{gold.toLocaleString()}</b></span></section>
        {gold<cost&&<p className="text-center text-[11px] font-black text-red-300">ダイヤが足りません（あと {(cost-gold).toLocaleString()}）</p>}
        <PlateButton wide disabled={reincarnateSkillKey==null||!batch.ok||gold<cost||reincarnateProcessingRef.current} {...countGuard.press} onClick={countGuard.guard(executeMasuReincarnation)} className="w-full">{gold<cost?'ダイヤが足りません':reincarnateSkillKey==null?'固有技を選んでください':times>1?`${times}回まとめて転生する`:'転生する'}</PlateButton></div></div>;
    
}

function MasuTranscendenceScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, buildUnifiedMonsterEntries, executeMasuTranscendence, gold,
  masuMons, monsterDisplayFlags, monsterEntryMatchesDisplayFlags, monsterEntryMatchesLineage, monsterRosterIds,
  onBackToTemple, ownedItems, renderMonsterCardBody, renderMonsterSortFilterBar, setTranscendError,
  setTranscendSelectedId, sortMonsterEntries, transcendError, transcendProcessingRef, transcendSelectedId,
}) {

      const psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
      const selected = masuMons.find(m=>String(m.id)===String(transcendSelectedId));
      if (!selected) {
        const entries = sortMonsterEntries(buildUnifiedMonsterEntries([], masuMons, monsterRosterIds))
          .filter(e=>e.type==='masu'&&monsterEntryMatchesDisplayFlags(e, monsterDisplayFlags)&&monsterEntryMatchesLineage(e));
        return <div data-mh-screen className={SCREEN_SHELL_CLASS}>
          <ScreenHead title="超越" accent="text-amber-200" onBack={onBackToTemple} backLabel="神殿へ戻る"/>
          <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="transcendence" compact collapseKey="temple:transcendence"/></div>
          {/* 2026-12-06 r1206-003: 3行の説明 + 黄の帯 + 1行の説明を、神殿の絵の帯の石の札(要る物と所持)と1行の説明にまとめた。数は前と同じ定数から */}
          <TempleBand plate={<><span>要る物 <span aria-hidden="true">🌈</span><b>{TRANSCEND_PSYCHE_COST.toLocaleString()}</b> <Gem size={12} aria-hidden="true"/><b>{TRANSCEND_DIAMOND_COST.toLocaleString()}</b></span><span>所持 <span aria-hidden="true">🌈</span><b className={psycheHave<TRANSCEND_PSYCHE_COST?'is-short':''}>{psycheHave.toLocaleString()}</b></span></>}/>
          <ScreenLead>Lv.{MAX_MASU_LEVEL_CAP}・虹★{BREAKTHROUGH_STARS_PER_TIER}のマスモンだけ。上限がLv.{TRANSCEND_LEVEL_CAP}へ<span className={homeRefreshOn()?"whitespace-nowrap":undefined}>(1体1回)</span></ScreenLead>
          {renderMonsterSortFilterBar({singleType:true})}
          <div className={SCREEN_LIST_CLASS}>{entries.length===0?<ScreenEmpty emoji="✨" lines={masuMons.length===0?['まだマスモンがいません。','勇者モンでランを終えると登録できます。']:['表示できるマスモンがいません。','並べ替え・絞り込みの設定を見直してください。']}/>:<div className="grid grid-cols-3 gap-2 pb-3">{templeReadyFirst(entries,(masu)=>canTranscendMasu(masu).ok?0:normalizeMasuProgression(masu).transcended?2:1).map(({masu})=>{
            const base=ALL_PLAYER_MONSTERS[masu.baseId]; if(!base) return null;
            const lvl=masuBondLevelInfo(masu); const normalized=normalizeMasuProgression(masu);
            const eligible=canTranscendMasu(masu);
            return <button key={masu.id} data-transcend-candidate={masu.id} disabled={!eligible.ok} onClick={()=>{setTranscendSelectedId(masu.id);setTranscendError('');}} style={MONSTER_CARD_STYLE} className={`${MONSTER_CARD_CLASS} ${templeMonCard()} disabled:opacity-60`}>
              {renderMonsterCardBody({masu,base,status:<span className={`text-[10px] font-black leading-tight ${normalized.transcended?'text-amber-300':eligible.ok?'text-emerald-300':'text-slate-400'}`}>{normalized.transcended?'超越済み':eligible.ok?'超越できます':!isFinalBreakthroughCount(normalized.rebirthCount)?`突破あと${FINAL_BREAKTHROUGH_COUNT-normalized.rebirthCount}回`:`あとLv.${MAX_MASU_LEVEL_CAP-lvl.level}`}</span>})}
            </button>;
          })}</div>}</div>
        </div>;
      }
      const base=ALL_PLAYER_MONSTERS[selected.baseId];
      const lvl=masuBondLevelInfo(selected);
      const normalized=normalizeMasuProgression(selected);
      const plan=buildMasuTranscendence({ masu:selected, gold, psycheOwned:psycheHave });
      // 2026-12-06 r1206-003: 紺の札に丸い顔 + 5段落の説明 + 黒い枠2つ + 赤い帯 + 3色のグラデーションのボタンを、
      // 神殿の絵にモンスターを全身で立たせる形へ。説明は石の色の札に2行・費用は下の石の札1行・決めるボタンは金の板。押した先・値・条件は前と同じ
      const psycheShort=psycheHave<TRANSCEND_PSYCHE_COST, goldShort=gold<TRANSCEND_DIAMOND_COST;
      return <div data-mh-screen className={SCREEN_SHELL_CLASS} data-transcend-confirm={selected.id}>
        <ScreenHead title="超越の儀式" accent="text-amber-200" onBack={()=>{setTranscendSelectedId(null);setTranscendError('');}} backLabel="超越の一覧へ戻る" disabled={transcendProcessingRef.current}/>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-3`}>
          <TempleStage tall mon={<DyedMonsterImage baseId={selected.baseId} src={base?.imgUrl||base?.iconUrl} alt={selected.name} masuColors={getMasuColors(selected)}/>}
            plate={<><span><b>{selected.name}</b></span><span>Lv.{lvl.level} ・ 虹★{BREAKTHROUGH_STARS_PER_TIER}</span><span>上限Lv.{normalized.levelCap} → <b>{TRANSCEND_LEVEL_CAP}</b></span></>}/>
          <div className={`${TEMPLE_CARD_CLASS} rounded-xl border p-3 space-y-1 text-[11px] font-bold leading-relaxed text-slate-300`}>
            <p style={JA_LABEL_STYLE}>{jaWrap(`Lv.${MAX_MASU_LEVEL_CAP+1}からは強化ポイントの代わりに「超越ポイント」。基礎能力を永久に強化できます`)}</p>
            <p style={JA_LABEL_STYLE}>{jaWrap('超越と超越強化は、転生や強化ポイントリセットでも失われません')}</p>
          </div>
          {transcendError&&<div className="text-[11px] text-red-400 font-black text-center">{transcendError}</div>}
        </div>
        <div className={`${SCREEN_FOOTER_CLASS} space-y-2`}>
          <section data-quick-avoid className="mhp-plate-row" aria-label="超越に必要な物"><span>必要 <span aria-hidden="true">🌈</span><b className={psycheShort?'is-short':''}>{TRANSCEND_PSYCHE_COST.toLocaleString()}</b> <Gem size={12} aria-hidden="true"/><b className={goldShort?'is-short':''}>{TRANSCEND_DIAMOND_COST.toLocaleString()}</b></span><span>所持 <span aria-hidden="true">🌈</span><b>{psycheHave.toLocaleString()}</b> <Gem size={12} aria-hidden="true"/><b>{gold.toLocaleString()}</b></span></section>
          <p className="text-center text-[11px] font-black text-red-300">超越は取り消せません</p>
          <PlateButton wide data-transcend-execute disabled={!plan.ok||transcendProcessingRef.current} onClick={executeMasuTranscendence} className="w-full min-h-[52px]">{psycheShort?'虹のプシュケーが足りません':goldShort?'ダイヤが足りません':'超越する'}</PlateButton>
        </div>
      </div>;
    
}

function MasuSoulRankScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, buildUnifiedMonsterEntries, executeMasuSoulRankEvolution, gold,
  masuMons, monsterDisplayFlags, monsterEntryMatchesDisplayFlags, monsterEntryMatchesLineage, monsterRosterIds,
  onBackToTemple, ownedItems, renderMonsterCardBody, renderMonsterSortFilterBar, setSoulRankError,
  setSoulRankSelectedId, sortMonsterEntries, soulRankError, soulRankProcessingRef, soulRankSelectedId,
}) {

      const heroProofHave=ownedItemCount(ownedItems,HERO_PROOF_ITEM_ID);
      const selected=masuMons.find(m=>String(m.id)===String(soulRankSelectedId));
      if(!selected){
        const entries=sortMonsterEntries(buildUnifiedMonsterEntries([],masuMons,monsterRosterIds))
          .filter(e=>e.type==='masu'&&monsterEntryMatchesDisplayFlags(e,monsterDisplayFlags)&&monsterEntryMatchesLineage(e));
        return <div data-mh-screen className={SCREEN_SHELL_CLASS}>
          <ScreenHead title="魂格進化" accent="text-sky-200" onBack={onBackToTemple} backLabel="神殿へ戻る"/>
          <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="soulRank" compact collapseKey="temple:soulRank"/></div>
          {/* 2026-12-06 r1206-003: 2行の説明と黄の帯を、神殿の絵の帯の石の札(所持)と1行の説明にまとめた */}
          <TempleBand plate={<span><span aria-hidden="true">🏅</span>勇者の証 所持 <b>{heroProofHave.toLocaleString()}</b></span>}/>
          <ScreenLead>超越後、上限まで育てたマスモンのLv上限を+100</ScreenLead>
          {renderMonsterSortFilterBar({singleType:true})}
          <div className={SCREEN_LIST_CLASS}>{entries.length===0?<ScreenEmpty emoji="🏅" lines={masuMons.length===0?['まだマスモンがいません。','勇者モンでランを終えると登録できます。']:['表示できるマスモンがいません。','並べ替え・絞り込みの設定を見直してください。']}/>:<div className="grid grid-cols-3 gap-2 pb-3">{templeReadyFirst(entries,(masu)=>{const st=soulRankEvolutionStatus(masu);return st.ok?(st.levelReady?0:1):2;}).map(({masu})=>{
            const base=ALL_PLAYER_MONSTERS[masu.baseId];if(!base)return null;
            const status=soulRankEvolutionStatus(masu);
            const normalized=normalizeMasuProgression(masu);
            const canOpen=status.ok;
            const label=normalized.soulRankStage>0?'魂格'+['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][normalized.soulRankStage]:normalized.transcended?'超越済み':'未超越';
            // カードの幅に収まらない長い理由(「先に神殿で超越する必要があります。」)は、短い言い方にして枠からはみ出させない
            const sub=!normalized.transcended?'先に超越が必要':!status.ok?status.reason:status.levelReady?status.next.label+'へ進化可能':'Lv.'+status.next.requiredLevel+'で'+status.next.label;
            return <button key={masu.id} data-soul-rank-candidate={masu.id} disabled={!canOpen} onClick={()=>{setSoulRankSelectedId(masu.id);setSoulRankError('');}} style={MONSTER_CARD_STYLE} className={MONSTER_CARD_CLASS+' '+templeMonCard()+' disabled:opacity-60'}>
              {renderMonsterCardBody({masu,base,nameBand:true,status:<span className="block text-center"><b className="text-[10px] text-sky-200">{label}</b><small className={'block text-[10px] leading-tight '+(status.levelReady?'text-emerald-300':'text-slate-400')}>{sub}</small></span>})}
            </button>;
          })}</div>}</div>
        </div>;
      }
      const base=ALL_PLAYER_MONSTERS[selected.baseId];
      const status=soulRankEvolutionStatus(selected);
      if(!status.next){
        return <div data-mh-screen className={SCREEN_SHELL_CLASS}><ScreenHead title="魂格進化" accent="text-sky-200" onBack={()=>setSoulRankSelectedId(null)} backLabel="魂格進化の一覧へ戻る"/><div className="flex flex-1 min-h-0 items-center justify-center"><ScreenEmpty emoji="🏅" lines={['魂格Ⅴまで進化済みです。','これ以上の進化はありません。']}/></div></div>;
      }
      const plan=buildMasuSoulRankEvolution({masu:selected,gold,ownedItems});
      const next=status.next;
      const normalized=normalizeMasuProgression(selected);
      const level=masuBondLevelInfo(selected).level;
      const goldShort=Math.max(0,next.diamondCost-gold);
      const proofShort=Math.max(0,next.heroProofCost-heroProofHave);
      // 2026-12-06 r1206-003: 紺の札に丸い顔 + 黒い枠(必要な物の3行)+ 説明の枠 + 赤い帯 + 色の帯のボタンを、
      // 神殿の絵にモンスターを全身で立たせる形へ。必要な物は下の石の札1行(足りない物は赤)・決めるボタンは金の板。押した先・値・条件は前と同じ
      const levelShort=level<next.requiredLevel;
      return <div data-mh-screen data-soul-rank-confirm={selected.id} className={SCREEN_SHELL_CLASS}>
        <ScreenHead title={homeRefreshOn()?'魂格進化の儀':<span style={{color:next.accent}}>魂格進化の儀</span>} accent="text-sky-200" onBack={()=>{setSoulRankSelectedId(null);setSoulRankError('');}} backLabel="魂格進化の一覧へ戻る" disabled={soulRankProcessingRef.current}/>
        <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-3`}>
          <TempleStage xl mon={<DyedMonsterImage baseId={selected.baseId} src={base?.imgUrl||base?.iconUrl} alt={selected.name} masuColors={getMasuColors(selected)}/>}
            plate={<><span><b>{selected.name}</b></span><span>{status.currentLabel} → <b>{next.label}</b></span><span>上限Lv.{normalized.levelCap} → <b>{next.levelCap}</b></span></>}/>
          <ScreenLead>{`進化しても現在Lv.${level}のまま。上限だけ${next.levelCap}へ`}</ScreenLead>
          {soulRankError&&<div className="text-[11px] text-red-400 font-black text-center">{soulRankError}</div>}
        </div>
        <div className={`${SCREEN_FOOTER_CLASS} space-y-2`}>
          <section data-quick-avoid className="mhp-plate-row" aria-label="魂格進化に必要な物"><span>必要 Lv.<b aria-label={`必要Lv ${next.requiredLevel}`} className={levelShort?'is-short':''}>{next.requiredLevel}</b> <Gem size={12} aria-hidden="true"/><b aria-label={`必要ダイヤ ${next.diamondCost}`} className={goldShort>0?'is-short':''}>{next.diamondCost.toLocaleString()}</b> <span aria-hidden="true">🏅</span><b aria-label={`必要な勇者の証 ${next.heroProofCost}`} className={proofShort>0?'is-short':''}>{next.heroProofCost.toLocaleString()}</b></span><span>所持 Lv.<b>{level}</b> <Gem size={12} aria-hidden="true"/><b>{gold.toLocaleString()}</b> <span aria-hidden="true">🏅</span><b>{heroProofHave.toLocaleString()}</b></span></section>
          <p className="text-center text-[11px] font-black text-red-300">魂格進化は取り消せません</p>
          <PlateButton wide data-soul-rank-execute disabled={!plan.ok||soulRankProcessingRef.current} onClick={executeMasuSoulRankEvolution} className="w-full min-h-[52px]">{plan.ok?next.label+'へ進化する':levelShort?'Lv.が足りません':goldShort>0?'ダイヤが足りません':proofShort>0?'勇者の証が足りません':String(plan.reason||'').replace(/。$/,'')}</PlateButton>
        </div>
      </div>;
    
}

function MasuRegenerationResult({
  onCloseRegenerationResult, regenerationResult,
}) {
if (homeRefreshOn()) return <RefreshDiscRite key={regenerationResult.masu.id} masu={regenerationResult.masu} base={regenerationResult.base} again={regenerationResult.cost>0} onClose={onCloseRegenerationResult}/>;
const statRows=[['ライフ','hp','baseHp'],['ちから','atk','baseAtk'],['丈夫さ','def','baseDef'],['ガッツ','guts','baseGuts']];return <div className="mh-regeneration-animation" role="dialog" aria-modal="true"><img src={REGENERATION_DISC_IMAGE} alt="円盤石" className="mh-regeneration-disc"/><div className="mh-regeneration-born"><img src={regenerationResult.base.iconUrl} style={monsterArtStyle(regenerationResult.base.iconUrl, undefined, "w-28 h-28 object-contain mx-auto")} alt={regenerationResult.masu.name} className="w-28 h-28 object-contain mx-auto"/><h3>モンスター誕生！</h3><div className="text-[10px] text-slate-400 font-bold mt-1">ベースモンの基礎値との差</div><div className="grid grid-cols-2 gap-1 text-[11px] text-left mt-2">{statRows.map(([label,key,baseKey])=>{const value=regenerationResult.masu.individualStats[key];const delta=value-regenerationResult.base[baseKey];return <span key={key}>{label} <b>{value} <small className={`text-[10px] ${delta>0?'text-emerald-300':delta<0?'text-red-300':'text-slate-400'}`}>（{delta>0?'+':delta<0?'':'±'}{delta}）</small></b></span>;})}</div><button onClick={onCloseRegenerationResult} className="mt-4 w-full min-h-[52px] rounded-xl bg-amber-500 text-sm font-black text-black active:scale-[.98]">一覧へ戻る</button></div></div>;
}

function MasuLevelCapCompensation({
  levelCapCompensation, onCloseLevelCapCompensation,
}) {
  return (
<div className="fixed inset-0 flex items-center justify-center p-5" style={{position:'fixed',inset:0,paddingTop:'max(20px, env(safe-area-inset-top))',paddingBottom:'max(20px, env(safe-area-inset-bottom))',zIndex:50000,backgroundColor:'rgba(2,6,23,.96)'}}><div className="max-w-sm w-full rounded-2xl border-2 border-amber-400 bg-slate-900 p-6 text-center"><Gem size={38} className="text-amber-300 mx-auto mb-3"/><h2 className="font-black text-lg mb-2">Lv30上限補償</h2><p className="text-[11px] text-slate-300 leading-relaxed">Lv30を超えていた未限界突破マスモンの超過絆経験値を削除し、同数のダイヤへ還元しました。</p><div className="text-2xl text-amber-300 font-black my-4">+{levelCapCompensation.diamonds.toLocaleString()} ダイヤ</div><button onClick={onCloseLevelCapCompensation} className="w-full min-h-[52px] rounded-2xl bg-amber-500 text-sm font-black text-black active:scale-[.98]">受け取る</button></div></div>
  );
}

// 魂格の救済のお知らせ(2026-12-22)。どのマスモンが、Lv.いくつまで育てられるようになったかだけを出す
function MasuSoulRankRescueNotice({ masus, onClose }) {
  return (
    <div data-soul-rank-rescue-notice role="dialog" aria-modal="true" aria-label="マスモンのお知らせ" className="fixed inset-0 flex items-center justify-center p-5" style={{position:'fixed',inset:0,paddingTop:'max(20px, env(safe-area-inset-top))',paddingBottom:'max(20px, env(safe-area-inset-bottom))',zIndex:49998,backgroundColor:'rgba(2,6,23,.96)'}}>
      <div className="flex max-h-full w-full max-w-sm flex-col rounded-2xl border-2 border-sky-400 bg-slate-900 p-5 text-center">
        <h2 className="text-lg font-black text-white"><span className="inline-block">また育てられるように</span><span className="inline-block">なりました</span></h2>
        <p className="mt-2 text-[13px] font-bold leading-relaxed text-slate-300"><span className="inline-block">魂格を引き継いだあと、</span><span className="inline-block">レベルが上がらなくなっていた</span><span className="inline-block">マスモンを直しました。</span></p>
        <div className="mt-3 min-h-0 space-y-2 overflow-y-auto">{masus.map(m=><div key={m.id} className="rounded-xl border border-white/10 bg-slate-950 px-3 py-2">
          <div className="break-words text-[14px] font-black text-white">{m.name}</div>
          <div className="text-[13px] font-black text-sky-200">Lv.{m.level} ／ 上限 Lv.{m.levelCap}</div>
        </div>)}</div>
        <div className="mt-4 shrink-0"><PlateButton wide className="w-full" onClick={onClose}>分かった</PlateButton></div>
      </div>
    </div>
  );
}

function MasuInheritedUniqueCompensation({
  setInheritedUniqueCompensation,
}) {
  return (
<div className="fixed inset-0 flex items-center justify-center p-5" style={{position:'fixed',inset:0,paddingTop:'max(20px, env(safe-area-inset-top))',paddingBottom:'max(20px, env(safe-area-inset-bottom))',zIndex:49999,backgroundColor:'rgba(2,6,23,.96)'}}><div className="max-w-sm w-full rounded-2xl border-2 border-fuchsia-400 bg-slate-900 p-6 text-center"><div className="text-4xl mb-3">🌈</div><h2 className="font-black text-lg mb-2">お詫びの配布</h2><p className="text-[11px] text-slate-300 leading-relaxed">継承固有技Lv不具合修正のお詫びとして虹のプシュケー×20を配布しました。</p><button onClick={()=>setInheritedUniqueCompensation(false)} className="mt-5 w-full min-h-[52px] rounded-2xl bg-fuchsia-500 text-sm font-black text-white active:scale-[.98]">確認</button></div></div>
  );
}

function MasuRebirthAnimation({
  rebirthAnimation,
}) {
  React.useEffect(()=>{ if(typeof assistantLifeTemplePerk==='function') void assistantLifeTemplePerk(); },[]); // 助手ライフ: 神殿にいる助手との仲良し度(1日1回)

      if (homeRefreshOn()) return <RefreshRebirthRite key={rebirthAnimation.masu.id} a={rebirthAnimation}/>;
      const starList=breakthroughStars(rebirthAnimation.masu.rebirthCount||1);
      const finalBreak=isFinalBreakthroughCount(rebirthAnimation.masu.rebirthCount);
      return <div className="mh-breakthrough-animation" role="status" aria-live="polite">
        <div className="mh-breakthrough-beam"></div>
        <div className="mh-breakthrough-ring"></div>
        <div className="mh-breakthrough-cap">レベル上限<b>Lv.{rebirthAnimation.masu.levelCap}</b></div>
        <div className="mh-breakthrough-mon"><DyedMonsterImage baseId={rebirthAnimation.masu.baseId} src={rebirthAnimation.base?.iconUrl} alt={rebirthAnimation.masu.name} masuColors={getMasuColors(rebirthAnimation.masu)} className="w-full h-full object-contain"/></div>
        {/* 新しく増えた★は先頭。最終限界突破では5個とも虹になるので全部を「増えた★」として光らせる */}
        <div className="mh-breakthrough-stars" aria-hidden="true">{starList.map((s,i)=>renderBreakthroughStar(s,i,{ className:`${s.image?'mh-rainbow-breakthrough-star ':''}${(finalBreak||i===0)?'is-new':'is-old'}` }))}</div>
        <div className="mh-breakthrough-copy"><b>{finalBreak?'最終限界突破！':'限界突破！'}</b><span>{finalBreak?'★ が虹になりました':'★ が1つ増えました'}</span><span>{rebirthAnimation.raisesSkill===false?`固有技ポイント +1（所持 ${rebirthAnimation.keptSkillPoints}）`:`${rebirthAnimation.skillName} Lv.${rebirthAnimation.skillLevel}へ進化`}</span><span>強化ポイント +{rebirthAnimation.gainedPoints}</span></div>
      </div>;
    
}

function MasuTranscendAnimation({
  transcendAnimation,
}) {
  React.useEffect(()=>{ if(typeof assistantLifeTemplePerk==='function') void assistantLifeTemplePerk(); },[]); // 助手ライフ: 神殿にいる助手との仲良し度(1日1回)
  if (homeRefreshOn()) return <RefreshTranscendRite key={transcendAnimation.masu.id} a={transcendAnimation}/>;
  return (
<div className="mh-transcend-animation" role="status" aria-live="polite">
      <div className="mh-transcend-converge" aria-hidden="true"><i style={{'--i':0}}/><i style={{'--i':1}}/><i style={{'--i':2}}/><i style={{'--i':3}}/><i style={{'--i':4}}/><i style={{'--i':5}}/><i style={{'--i':6}}/><i style={{'--i':7}}/></div>
      <div className="mh-transcend-halo" aria-hidden="true"></div>
      <div className="mh-transcend-halo is-second" aria-hidden="true"></div>
      <div className="mh-transcend-rays" aria-hidden="true"></div>
      <div className="mh-transcend-mon"><DyedMonsterImage baseId={transcendAnimation.masu.baseId} src={transcendAnimation.base?.iconUrl} alt={transcendAnimation.masu.name} masuColors={getMasuColors(transcendAnimation.masu)} className="w-full h-full object-contain"/></div>
      <div className="mh-transcend-flash" aria-hidden="true"></div>
      <div className="mh-transcend-shock" aria-hidden="true"></div>
      <div className="mh-transcend-title" aria-hidden="true">超　越</div>
      <div className="mh-transcend-mark" aria-hidden="true"><TranscendenceBadge transcended/></div>
      <div className="mh-transcend-copy"><b>超越完了！</b><span>Lv上限 {transcendAnimation.fromLevelCap} → {transcendAnimation.toLevelCap}</span><span>Lv{MAX_MASU_LEVEL_CAP+1}以降が解放されました</span><span>超越ポイントが解放されました</span></div>
    </div>
  );
}

function MasuSoulRankAnimation({
  soulRankAnimation,
}) {
  React.useEffect(()=>{ if(typeof assistantLifeTemplePerk==='function') void assistantLifeTemplePerk(); },[]); // 助手ライフ: 神殿にいる助手との仲良し度(1日1回)
  // 魂格の段階の色で燃え上がり、光の輪が広がって、段階名とLv上限が数え上がる。
  // 魂格Ⅴだけは5色が混ざった特別な背景にする(色は step.accent が正本)
  const a = soulRankAnimation;
  const reduced = prefersReducedMotion();
  const [cap, setCap] = useState(a.fromLevelCap);
  useEffect(()=>{
    const start = Date.now(), rampMs = reduced ? 300 : 1800, delay = reduced ? 0 : 1900;
    const tick = setInterval(()=>{
      const t = Math.min(1, Math.max(0, (Date.now()-start-delay)/rampMs)), eased = 1-Math.pow(1-t,3);
      setCap(Math.round(a.fromLevelCap + (a.toLevelCap-a.fromLevelCap)*eased));
      if (t>=1) clearInterval(tick);
    }, 40);
    return ()=>clearInterval(tick);
  }, []);
  const roman = ['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'];
  if (homeRefreshOn()) return <RefreshSoulRite key={a.masu.id} a={a}/>;
  return (
<div data-soul-rank-animation role="status" aria-live="polite" className={`mh-soulevo${a.toStage===5?' is-final':''}`} style={{'--accent':a.step.accent}}>
      <div className="mh-soulevo-beams" aria-hidden="true">{Array.from({length:9},(_,i)=><i key={i} style={{'--i':i}}></i>)}</div>
      <div className="mh-soulevo-wave" aria-hidden="true"><i></i><i></i><i></i></div>
      <div className="mh-soulevo-mon mh-reincarnate-stack"><DyedMonsterImage baseId={a.masu.baseId} src={a.base?.iconUrl||a.base?.imgUrl} alt={a.masu.name} masuColors={getMasuColors(a.masu)} className="w-full h-full object-contain"/><SoulRankAura soulRankStage={a.toStage} className="is-ceremony"/><RebirthStars count={a.masu.rebirthCount} className="mh-rebirth-stars-overlay"/></div>
      <div className="mh-soulevo-sparks" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i} style={{'--i':i}}></i>)}</div>
      <div className="mh-soulevo-flash" aria-hidden="true"></div>
      <div className="mh-soulevo-copy">
        <div className="mh-soulevo-kicker">SOUL RANK</div>
        <div className="mh-soulevo-from">{a.fromStage>0?'魂格'+roman[a.fromStage]:'超越'} →</div>
        <div className="mh-soulevo-label">{a.step.label}</div>
        <div className="mh-soulevo-cap">Lv上限 <b>{cap}</b></div>
        <div className="mh-soulevo-sub">{a.fromLevelCap} → {a.toLevelCap}</div>
      </div>
    </div>
  );
}

function MasuReincarnateAnimation({
  reincarnateAnimation,
}) {
  React.useEffect(()=>{ if(typeof assistantLifeTemplePerk==='function') void assistantLifeTemplePerk(); },[]); // 助手ライフ: 神殿にいる助手との仲良し度(1日1回)
  if (homeRefreshOn()) return <RefreshReincarnateRite key={reincarnateAnimation.masu.id} a={reincarnateAnimation}/>;
  return (
<div className="mh-reincarnation-animation" role="status" aria-live="polite">
      {/* 層の順番はCSSのz-indexで決めている(放射光0 → 本体1 → 粒2 → 輪3 → 閃光5 → 文字6)。
          魂格オーラは魂格を持つ個体にしか出ないので、ここに並ぶ層だけで演出が成立するようにしてある */}
      <div className="mh-reincarnation-light"></div>
      <div className="mh-reincarnation-rays" aria-hidden="true"></div>
      <div className="mh-reincarnation-mon mh-reincarnate-stack"><DyedMonsterImage baseId={reincarnateAnimation.masu.baseId} src={reincarnateAnimation.base?.iconUrl||reincarnateAnimation.base?.imgUrl} alt={reincarnateAnimation.masu.name} masuColors={getMasuColors(reincarnateAnimation.masu)} className="w-full h-full object-contain"/><SoulRankAura soulRankStage={normalizeMasuProgression(reincarnateAnimation.masu).soulRankStage} className="is-ceremony"/><RebirthStars count={reincarnateAnimation.masu.rebirthCount} className="mh-rebirth-stars-overlay"/></div>
      {/* ① ほどけた魂が上へ昇る。--x は左右のばらけ方 */}
      <div className="mh-reincarnation-souls" aria-hidden="true">{[-30,16,-8,34,-38,6,24,-18,40,-12,28,-24].map((x,i)=><i key={i} style={{'--i':i,'--x':x}}/>)}</div>
      {/* ② 外周から中央へ集まる光 */}
      <div className="mh-reincarnation-converge" aria-hidden="true">{Array.from({length:8},(_,i)=><i key={i} style={{'--i':i}}/>)}</div>
      <div className="mh-reincarnation-halo" aria-hidden="true"></div>
      <div className="mh-reincarnation-halo is-second" aria-hidden="true"></div>
      <div className="mh-reincarnation-flash" aria-hidden="true"></div>
      <div className="mh-reincarnation-title" aria-hidden="true">転　生</div>
      {/* 何回目の転生かをその場で出す。一覧・詳細と同じバッジを大きくしただけなので、
          あとから見返したときに同じ印で結び付く */}
      <div className="mh-reincarnation-mark"><ReincarnateBadge count={normalizeMasuProgression(reincarnateAnimation.masu).reincarnateCount}/></div>
      <div className="mh-reincarnation-copy">{reincarnateAnimation.bulk?<><b>{reincarnateAnimation.bulk}体・計{reincarnateAnimation.total||reincarnateAnimation.bulk}回の転生完了！</b><span>1回ごとにLv.−{REINCARNATE_LEVEL_DROP}・強化ポイント +{REINCARNATE_POINTS}</span><span>固有技ポイント +1 ずつ</span><span>強化は詳細から振り直せます</span></>:<><b>{reincarnateAnimation.times>1?`転生 ×${reincarnateAnimation.times} 完了！`:'転生完了！'}</b><span>Lv.{reincarnateAnimation.fromLevel} → Lv.{reincarnateAnimation.nextLevel}</span><span>{reincarnateAnimation.raisesSkill===false?`固有技ポイント +1（所持 ${reincarnateAnimation.keptSkillPoints}）`:`${reincarnateAnimation.skillName} Lv.${reincarnateAnimation.skillLevel}へ進化`}</span><span>強化ポイント {reincarnateAnimation.nextPoints} を振り直せます</span></>}</div>
    </div>
  );
}

function MasuDonationAnimation({
  donationAnimation,
}) {
  React.useEffect(()=>{ if(typeof assistantLifeTemplePerk==='function') void assistantLifeTemplePerk(); },[]); // 助手ライフ: 神殿にいる助手との仲良し度(1日1回)
  if (homeRefreshOn()) return <RefreshDonationRite a={donationAnimation}/>;
  return (
<div className="mh-donation-animation" role="status" aria-live="polite" aria-label="寄付を処理中"><div className="mh-donation-beam"></div><div className="mh-donation-monster"><DyedMonsterImage baseId={donationAnimation.baseId} src={donationAnimation.src} alt={donationAnimation.name} masuColors={donationAnimation.colors} className="w-full h-full object-contain"/></div><div className="mh-donation-gem"><Gem size={42}/></div><div className="mh-donation-particles">{Array.from({length:8},(_,i)=><i key={i} style={{'--i':i}}></i>)}</div><div className="mh-donation-copy">神殿へ寄付中…</div></div>
  );
}
