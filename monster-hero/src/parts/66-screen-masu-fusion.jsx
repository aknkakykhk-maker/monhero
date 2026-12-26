// ==== 画面: マスモン合体(gameState === 'MASU_FUSION') ====
//
// MonsterHeroGame から切り出した16本目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-9)。
// MASU_* でいちばん大きい画面(約37千字)。
//
// 【この画面ならではの注意】
// ・合体の実行は保存を伴う(複数キーを同時に書く取引)。中身は MonsterHeroGame 側に残して
//   props で受ける。CLAUDE.md ⑦ のとおり保存の順序には触らない
// ・魂格の継承切替(soulRankInherit)は masu/soul-rank-step5a-check が見ているので、
//   目印(data-soul-rank-inherit-fusion / -result)を消さない
// ・並べ替えと供モンの選択はこの画面の中の関数(sortMasuList / toggleFusionSub /
//   continueWithFusionSubs)なので、そのまま持ってくる

function MasuFusionScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, continueFusionFlow, executeMasuFusion,
  fusionAnimPhase, fusionInheritSoulRank, fusionInheritUniqueIds, fusionMainId,
  fusionProcessingRef, fusionResultData, fusionSortDir, fusionSortKey, fusionStep,
  fusionSubIds, getMasuMon, gold, masuMons, onClose, ownedItems, renderMonsterCardBody,
  renderScreenNote, resetFusionFlow, setFusionInheritSoulRank, setFusionInheritUniqueIds,
  setFusionMainId, setFusionResultData, setFusionSortDir, setFusionSortKey, setFusionStep,
  setFusionSubId, setFusionSubIds, setMasuMonDetail, lockedMasuIds=[],
  fusionInheritSkillKeys={}, setFusionInheritSkillKeys=()=>{},
}) {
  React.useEffect(()=>{ if(fusionResultData&&typeof assistantLifeTemplePerk==='function') void assistantLifeTemplePerk(); },[!!fusionResultData]); // 助手ライフ: 合体を終えたとき、神殿にいる助手との仲良し度(1日1回)

      // 戻り先(TEMPLE)の指定は本体に残す。この画面は「閉じる」とだけ言う
      const closeFusion = onClose;
      const fusedBorder = (masu) => (masu.fusionHistory||[]).length>0 ? 'border-amber-400 ring-1 ring-amber-400' : 'border-violet-400/40';
      // 合体の仕様説明。何が引き継がれて何が消えるのか、固有技の引き継ぎ条件は何かが
      // 画面から読み取れず分かりにくかったため、選択画面の余白に常設で出す
      // 合体画面の一覧の並べかえ。押すたびに昇順/降順が入れ替わる
      const FUSION_SORT_OPTIONS = [
        { key: 'bond', label: '絆レベル' },
        { key: 'lineage', label: '血統' },
        { key: 'name', label: '名前' },
        { key: 'fused', label: '合体回数' },
      ];
      const sortMasuList = (list) => {
        const dir = fusionSortDir === 'asc' ? 1 : -1;
        const val = (m) => {
          if (fusionSortKey === 'bond') return masuBondLevelInfo(m).level;
          if (fusionSortKey === 'fused') return (m.fusionHistory||[]).length;
          if (fusionSortKey === 'lineage') return (ALL_PLAYER_MONSTERS[m.baseId]||{}).name || '';
          return m.name || '';
        };
        return [...list].sort((a,b)=>{
          const va = val(a), vb = val(b);
          if (typeof va === 'string') return va.localeCompare(vb, 'ja') * dir;
          return (va - vb) * dir;
        });
      };
      // 320幅で右の札が切れて、続きがあると気づけなかった(2026-10-27)。札の余白を詰め、右端をぼかして続きを知らせる。
      // 最後の札がぼけないよう、末尾に小さい余白を置く
      // 横に送る札の列にも mh-scroll が付くので、画面の直下に置くと横持ちの2列の仕組み(index.html の [data-mh-screen]:has(> .mh-scroll))が
      // 一覧と取り違えて右の列の全高へ置き、一覧のカードと重なっていた(2026-10-27 ジン部長の見回り)。ひと包みして直下から外す
      const fusionSortBar = (
        <div className="shrink-0">
        <div className="flex items-center gap-1.5 mb-2 shrink-0 overflow-x-auto mh-scroll pb-0.5" role="group" aria-label="合体一覧の並べ替え" style={{WebkitMaskImage:'linear-gradient(to right,#000 calc(100% - 18px),transparent)',maskImage:'linear-gradient(to right,#000 calc(100% - 18px),transparent)'}}>
          <span className="shrink-0 text-[10px] font-black text-slate-400">並べ替え</span>
          {FUSION_SORT_OPTIONS.map(o=>{
            const active = fusionSortKey === o.key;
            return (
              <button key={o.key} onClick={()=>{ if(active) setFusionSortDir(d=>d==='asc'?'desc':'asc'); else { setFusionSortKey(o.key); setFusionSortDir('desc'); } }}
                aria-pressed={active} className={`shrink-0 min-h-[44px] px-3 max-[359px]:px-2 rounded-xl text-[11px] font-black border whitespace-nowrap active:scale-95 ${active?'border-amber-300/70 bg-amber-500/25 text-amber-100':'bg-slate-900 border-white/10 text-slate-300'}`}>
                {o.label}{active&&<span className="ml-0.5">{fusionSortDir==='asc'?'▲':'▼'}</span>}
              </button>
            );
          })}
          <span aria-hidden="true" className="shrink-0 w-3"/>
        </div>
        </div>
      );
      // ルールは5行あって画面の3分の1を占めていた。主役はモンスターの一覧なので、
      // ふだんは1行だけ出して「詳しく」で開く
      // (2026-09-07・ユーザー指摘「モンスターの部分がメインなのに
      //  他でスペースを取りすぎて肝心なとこが窮屈で見にくい」)
      const fusionGuide = renderScreenNote('fusion',
        '主が残り、副の絆経験値は主へ',
        ['上がった絆レベルの数だけ、主が強化ポイントを獲得します。',
         '主の名前・見た目・間合い適性・ステータス強化はそのまま維持されます（副の強化は引き継がれません）。',
         '技を引き継がない合体は0ダイヤ、引き継ぐ合体は3000ダイヤです。',
         '固有技の引き継ぎは、副が絆Lv.30以上のときだけ選べます。条件を満たすと副の固有技が主に記録されます。']);

      if (fusionStep==='main') {
        return (
          <div data-mh-screen className={SCREEN_SHELL_CLASS}>
            {/* 2026-12-06 r1206-003: 見出しの下の2行の補足は、下の説明(主が残り…)と同じことなので消し、神殿の絵の帯を置いた */}
            <ScreenHead title="合体・主を選ぶ" accent="text-violet-400" onBack={closeFusion} backLabel="神殿へ戻る"/>
            <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="fusion" compact/></div>
            <TempleBand/>
            {fusionGuide}
            {fusionSortBar}
            <div className={SCREEN_LIST_CLASS}>
              {masuMons.length===0?(
                <ScreenEmpty emoji="🐾" lines={['まだマスモンがいません。','勇者モンでランを終えると登録できます。']}/>
              ):(
              <div className="grid grid-cols-3 gap-2.5 pb-4">
                {sortMasuList(masuMons).map(masu=>{
                  const base = ALL_PLAYER_MONSTERS[masu.baseId];
                  if (!base) return null;
                  return (
                    <div key={masu.id} className="relative">
                      {/* 主を選ぶだけの画面なので、絆Lvだけを出す(総合力・強化Pは渡さない)。
                          カードそのものは一覧と同じ共通実装を通すので、染色・限界突破★・
                          転生オーラ・超越マークは他の画面とそろう */}
                      <button onClick={()=>{setFusionMainId(masu.id); setFusionSubId(null); setFusionSubIds([]); setFusionStep('sub');}} style={MONSTER_CARD_STYLE} className={`${MONSTER_CARD_CLASS} ${templeMonCard()}`}>
                        {renderMonsterCardBody({masu,base,mon:null,sub:null})}
                      </button>
                      {/* 24pxの丸のままでは押しにくいので、当たり判定だけ44pxへ広げる(見た目の丸は同じ位置・同じ大きさ) */}
                      <button aria-label="詳しく見る" onClick={(ev)=>{ev.stopPropagation(); setMasuMonDetail(masu);}} className="absolute top-0 right-0 z-10 w-11 h-11 p-1 flex items-start justify-end active:scale-90"><span className="w-6 h-6 rounded-full bg-black/70 border border-white/20 flex items-center justify-center"><Info size={12} className="text-white"/></span></button>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          </div>
        );
      }

      if (fusionStep==='sub') {
        const main = getMasuMon(fusionMainId);
        if (!main) { resetFusionFlow(); return null; }
        const candidates = sortMasuList(masuMons.filter(m=>m.id!==fusionMainId));
        const candidateIds = new Set(candidates.map(m=>m.id));
        // お気に入り(🔒)の子は副にできない(合体すると副はいなくなるため)。前に選んでいた場合も外して数える
        const selectedSubs = fusionSubIds.map(id=>getMasuMon(id)).filter(m=>m && candidateIds.has(m.id) && !isMasuLocked(lockedMasuIds, m.id));
        const totalSubXp = selectedSubs.reduce((sum, sub)=>sum+cappedBondXp(sub), 0);
        const plannedXp = cappedBondXp(main, totalSubXp);
        const plannedLevel = bondLevelInfo(plannedXp).level;
        const toggleFusionSub = (id) => { if (isMasuLocked(lockedMasuIds, id)) return; setFusionSubIds(prev => prev.includes(id) ? prev.filter(selectedId=>selectedId!==id) : [...prev, id]); };
        const continueWithFusionSubs = () => {
          if (selectedSubs.length === 0) return;
          setFusionSubId(selectedSubs[0].id);
          setFusionInheritUniqueIds([]);
          setFusionInheritSkillKeys({});
          setFusionStep('confirm');
        };
        return (
          <div data-mh-screen className={SCREEN_SHELL_CLASS}>
            <ScreenHead title="合体・副を選ぶ" accent="text-violet-400" backLabel="主を選ぶへ戻る"
              onBack={()=>{setFusionMainId(null); setFusionSubId(null); setFusionSubIds([]); setFusionStep('main');}}/>
            {/* 2026-12-06 r1206-003: 見出しの下の2行の補足をやめ、神殿の絵の帯の左に「主」を立たせて、何を選ぶかは石の札に1行。下の紫の枠は石のふちに */}
            <TempleBand mon={<DyedMonsterImage baseId={main.baseId} src={ALL_PLAYER_MONSTERS[main.baseId]?.imgUrl||ALL_PLAYER_MONSTERS[main.baseId]?.iconUrl} alt={main.name} masuColors={getMasuColors(main)}/>}
              plate={<span style={{whiteSpace:'normal',display:'inline'}}>「<b>{main.name}</b>」に絆経験値を渡す「副」を選ぶ</span>}/>
            <div className="shrink-0 mb-2 rounded-2xl border border-[#e9dfc3]/40 bg-slate-950 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[13px] font-black text-white">副 <span className="text-violet-300">{selectedSubs.length}体</span>選択中</div>
                {selectedSubs.length>0&&<button onClick={()=>{setFusionSubId(null); setFusionSubIds([]);}} className="shrink-0 min-h-[44px] px-4 rounded-xl border border-white/15 bg-slate-900 text-[11px] font-black text-slate-200 active:scale-95">全て解除</button>}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] font-bold">
                <div className={`${SCREEN_PANEL_FLAT_CLASS} text-slate-300`}>獲得予定XP<span className="block text-sm text-cyan-300 font-black">+{totalSubXp.toLocaleString()}</span></div>
                <div className={`${SCREEN_PANEL_FLAT_CLASS} text-slate-300`}>主の予定値<span className="block text-sm text-emerald-300 font-black">Lv.{plannedLevel} / {plannedXp.toLocaleString()} XP</span></div>
              </div>
              {selectedSubs.length>0&&<div className="mt-2 max-h-16 overflow-y-auto mh-scroll space-y-1">{selectedSubs.map(sub=><div key={sub.id} className="flex justify-between gap-2 text-[11px] text-slate-200"><span className="truncate">{sub.name}・絆Lv.{masuBondLevelInfo(sub).level}</span><span className="shrink-0 text-cyan-300">+{cappedBondXp(sub).toLocaleString()} XP</span></div>)}</div>}
              {selectedSubs.length>1&&<div className="mt-2 rounded-xl border border-violet-500/60 bg-violet-950/40 px-3 py-1.5 text-[11px] leading-snug font-bold text-violet-200">選んだ順にまとめて合体。固有技の継承は次の画面で選べます</div>}
            </div>
            {fusionSortBar}
            {/* 一覧と「確認へ」を1つの箱へ(副を2体選ぶと、低い横画面で「確認へ」が画面の外へ出ていた。2026-12-22 総点検203) */}
            <div className={SCREEN_LIST_PANE_CLASS}>
            <div className={SCREEN_LIST_CLASS}>
              {candidates.length===0?(
                <ScreenEmpty emoji="💫" lines={['合体できる他のマスモンがいません。','マスモンが2体以上いると合体できます。']}/>
              ):(
                <div className="grid grid-cols-3 gap-2.5 pb-4">
                  {candidates.map(masu=>{
                    const base = ALL_PLAYER_MONSTERS[masu.baseId];
                    if (!base) return null;
                    const locked = isMasuLocked(lockedMasuIds, masu.id);
                    const selected = !locked && fusionSubIds.includes(masu.id);
                    return (
                      <div key={masu.id} className="relative">
                        <button aria-pressed={selected} disabled={locked} data-fusion-sub-locked={locked?'1':undefined} onClick={()=>toggleFusionSub(masu.id)} style={MONSTER_CARD_STYLE} className={`${MONSTER_CARD_CLASS} relative ${templeMonCard()} ${locked?'opacity-60':selected?'is-on ring-2 ring-yellow-300/60':''}`}>
                          {renderMonsterCardBody({masu,base,mon:null,sub:null,status:locked?<span className="text-[10px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/25 border border-amber-300/50 text-amber-100">🔒 お気に入り</span>:null})}
                          {selected&&<div className="absolute top-1 left-1 z-10 w-6 h-6 rounded-full bg-violet-500 border-2 border-white flex items-center justify-center shadow-lg"><Check size={13} className="text-white" strokeWidth={4}/></div>}
                        </button>
                        <button aria-label="詳しく見る" onClick={(ev)=>{ev.stopPropagation(); setMasuMonDetail(masu);}} className="absolute top-0 right-0 z-10 w-11 h-11 p-1 flex items-start justify-end active:scale-90"><span className="w-6 h-6 rounded-full bg-black/70 border border-white/20 flex items-center justify-center"><Info size={12} className="text-white"/></span></button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <div className={SCREEN_FOOTER_CLASS}><button onClick={continueWithFusionSubs} disabled={selectedSubs.length===0} className="mh-button mh-button-primary w-full min-h-[52px] rounded-xl bg-violet-600 text-white text-[13px] font-black disabled:bg-slate-800 disabled:text-slate-400 active:scale-95">{selectedSubs.length>0?`副${selectedSubs.length}体で確認へ`:'合体に使うモンスターを選んでください'}</button></div>
            </div>
          </div>
        );
      }

      if (fusionStep==='confirm') {
        const main = getMasuMon(fusionMainId);
        const selectedSubs = fusionSubIds.map(id=>getMasuMon(id));
        const sub = selectedSubs[0];
        if (!main || selectedSubs.length===0 || selectedSubs.some(candidate=>!candidate)) { resetFusionFlow(); return null; }
        const mainBase = ALL_PLAYER_MONSTERS[main.baseId];
        const subBase = ALL_PLAYER_MONSTERS[sub.baseId];
        if (!mainBase || !subBase) { resetFusionFlow(); return null; }
        const mainLvl = masuBondLevelInfo(main);
        const subLvl = masuBondLevelInfo(sub);
        const inheritancePlan = buildFusionInheritancePlan({ main, subs:selectedSubs, selectedSubIds:fusionInheritUniqueIds, choiceBySubId:fusionInheritSkillKeys });
        const soulInheritancePreview = buildFusionSoulRankInheritancePlan({
          main, subs:selectedSubs, inherit:false, gold, ownedItems,
        });
        // 魂格継承ONなら、主の魂格/上限を先にプレビュー上だけ引き上げ、その上限で受取XPを再計算する。
        // OFFなら従来の主上限そのまま。副の魂格P最高到達Lv・特性はどちらでも持ち込まない。
        const previewMain = fusionInheritSoulRank && soulInheritancePreview.eligible
          ? soulInheritancePreview.previewMasu : main;
        const mainCap = normalizeMasuProgression(previewMain).levelCap;
        const subXp = selectedSubs.reduce((sum, candidate)=>sum+cappedBondXp(candidate), 0);
        const beforeXp = cappedBondXp(main);
        const soulDiamondCost = fusionInheritSoulRank ? soulInheritancePreview.diamondCost : 0;
        const soulHeroProofCost = fusionInheritSoulRank ? soulInheritancePreview.heroProofCost : 0;
        const goldAfterSoul = Math.max(0, donationDiamondValue(gold)-soulDiamondCost);
        const proofAfterSoul = Math.max(0, ownedItemCount(ownedItems,HERO_PROOF_ITEM_ID)-soulHeroProofCost);
        const previewItems = fusionInheritSoulRank
          ? { ...ownedItems, [HERO_PROOF_ITEM_ID]:proofAfterSoul }
          : ownedItems;
        const diamondSummary = buildFusionDiamondSummary({
          masu:previewMain, fusionXp:subXp, gold:goldAfterSoul,
          psycheOwned:ownedItemCount(previewItems, BREAKTHROUGH_ITEM_ID),
          mainLevel:mainLvl.level, subLevel:subLvl.level, inheritCount:inheritancePlan.inheritCount,
        });
        const { inheritCost, breakthroughDiamondCost, breakthroughPlan } = diamondSummary;
        const normalTotalDiamondCost = soulDiamondCost + diamondSummary.normalDiamondCost;
        const totalDiamondCost = soulDiamondCost + diamondSummary.totalDiamondCost;
        const normalDiamondAfter = donationDiamondValue(gold)-normalTotalDiamondCost;
        const diamondAfter = donationDiamondValue(gold)-totalDiamondCost;
        const normalDiamondShortage = Math.max(0,-normalDiamondAfter);
        const diamondShortage = Math.max(0,-diamondAfter);
        const soulProofShortage = fusionInheritSoulRank ? soulInheritancePreview.heroProofShortage : 0;
        const canAfford = normalDiamondShortage===0 && soulProofShortage===0;
        const afterXp = cappedBondXp(previewMain, subXp);
        const afterLvl = bondLevelInfo(afterXp);
        const gainedLevels = afterLvl.level - mainLvl.level;
        const gainedLevelPoints = gainedEnhancePointsBetweenLevels(mainLvl.level, afterLvl.level);
        const reincarnateTransfer = selectedSubs.reduce((total, candidate)=>{const transfer=transferableReincarnateBonus(candidate);return {points:total.points+transfer.points,count:total.count+transfer.count};},{points:0,count:0});
        // 上限で切り捨てられる絆経験値。あるときは事前に知らせる
        const wastedXp = Math.max(0, (beforeXp + subXp) - afterXp);
        const mainPointsNow = main.distAptPoints || 0;
        // 通常合体と「限界突破して合体」では、届くLv・入る経験値・使うダイヤが違う。2つを混ぜずに並べて見せる(2026-12-26)
        const breakLostXp = breakthroughPlan.wastedXp;
        const fusionRoutes = [
          { key:'normal', name:['通常合体'], level:afterLvl.level, gain:Math.max(0,afterXp-beforeXp), lost:wastedXp, psyche:0, diamond:normalTotalDiamondCost, left:normalDiamondAfter },
          ...(breakthroughPlan.count>0?[{ key:'break', name:['限界突破','して合体'], level:Math.min(breakthroughPlan.plannedLevel,breakthroughPlan.levelCap), gain:Math.max(0,subXp-breakLostXp), lost:breakLostXp, psyche:breakthroughPlan.psycheCost, diamond:totalDiamondCost, left:diamondAfter }]:[]),
        ];
        // 9桁(1億)からは縮める。320 幅で2列に並べても、となりの数字とくっつかないように
        const routeRow = (label, pick, cls) => <><span className="text-slate-400">{label}</span>{fusionRoutes.map(r=><span key={r.key} data-fusion-route={r.key} className={`text-right font-black tabular-nums ${cls(r)}`}>{pick(r)}</span>)}</>;
        // 上限を超えても、上限の次のLvに届かなければ限界突破は選べない。あといくつ要るかを出す
        const breakMissingXp = wastedXp>0 && breakthroughPlan.count===0 && mainCap<MAX_MASU_LEVEL_CAP ? Math.max(1, totalBondXpForLevel(mainCap+1)-(beforeXp+subXp)) : 0;
        return (
          <div data-mh-screen className={SCREEN_SHELL_CLASS}>
            <ScreenHead title="合体の確認" accent="text-violet-400" backLabel="副を選ぶへ戻る"
              onBack={()=>{setFusionSubId(null); setFusionStep('sub');}}/>
            <div className={SCREEN_LIST_CLASS}>
              {/* 2026-12-06 r1206-003: 64px の丸い顔2つ + ✨ を、神殿の舞台に主と副を全身で並べる形へ(主は大きく左・副は右)。役は下の石の札に */}
              <TempleStage pair={<><span className="main"><DyedMonsterImage baseId={main.baseId} src={mainBase.imgUrl||mainBase.iconUrl} alt={main.name} masuColors={getMasuColors(main)}/></span><span className="sub"><DyedMonsterImage baseId={sub.baseId} src={subBase.imgUrl||subBase.iconUrl} alt={sub.name} masuColors={getMasuColors(sub)}/></span></>} plate={<><span><b>{main.name}</b> 主(残る)</span><span><b>{sub.name}</b>{selectedSubs.length>1?` ほか`:''} 副{selectedSubs.length}体(全て消える)</span></>}/>
              {/* 合体後にどう変わるかの内訳。実行前に結果が分かるようにしている */}
              {soulInheritancePreview.needsTranscend&&<div data-soul-rank-inherit-locked className={`${TEMPLE_CARD_CLASS} mb-2 rounded-xl border p-3`}>
                <div className="text-[12px] font-black text-slate-300">魂格は引き継げません</div>
                <div className="text-[11px] font-bold leading-relaxed text-slate-400 mt-0.5">主が超越済みのときだけ引き継げます。先に神殿で「超越」してください。</div>
              </div>}
              {soulInheritancePreview.eligible&&<button
                type="button"
                data-soul-rank-inherit-fusion
                onClick={()=>setFusionInheritSoulRank(v=>!v)}
                role="switch"
                aria-checked={fusionInheritSoulRank}
                className={`${TEMPLE_CARD_CLASS} w-full mb-2 min-h-[44px] rounded-xl p-3 text-left active:translate-y-px ${fusionInheritSoulRank?'is-on border-2':'border'}`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12px] font-black text-sky-200">魂格を引き継いで合体</div>
                    <div className="text-[10px] font-bold text-slate-400 mt-0.5">
                      {soulInheritancePreview.currentStage>0?`魂格${['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][soulInheritancePreview.currentStage]}`:'魂格なし'}
                      {' → '}
                      魂格{['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][soulInheritancePreview.targetStage]}
                      {' ／ '}Lv上限 {normalizeMasuProgression(main).levelCap} → {soulInheritancePreview.targetLevelCap}
                    </div>
                    <div className="text-[11px] font-black mt-1 text-amber-200">
                      追加 {soulInheritancePreview.diamondCost.toLocaleString()}ダイヤ + 勇者の証{soulInheritancePreview.heroProofCost}
                    </div>
                    <div className="text-[10px] leading-relaxed text-slate-400 mt-1">副の魂格P・最高到達Lv・魂格特性はコピーしません。通常合体も選べます。</div>
                  </div>
                  {/* 入・切はランプで(iOS 風のつまみをやめた。決まり §3-3) */}
                  <span aria-hidden="true" className={`w-5 h-5 shrink-0 rounded-full border-2 ${fusionInheritSoulRank?'border-sky-100 bg-sky-300 shadow-[0_0_8px_#7dd3fc]':'border-slate-500 bg-slate-800'}`}></span>
                </div>
                {fusionInheritSoulRank&&soulInheritancePreview.heroProofShortage>0&&<div className="mt-1.5 text-[11px] font-black text-red-300">勇者の証 あと {soulInheritancePreview.heroProofShortage}</div>}
                {fusionInheritSoulRank&&soulInheritancePreview.diamondShortage>0&&<div className="mt-1.5 text-[11px] font-black text-red-300">魂格継承分だけでダイヤ あと {soulInheritancePreview.diamondShortage.toLocaleString()}</div>}
              </button>}
              {/* 選べる合体の中身を、いちばん先に見える所へ並べる。技の引き継ぎや魂格の継承を選ぶと、ここの数も変わる */}
              <div data-fusion-routes={fusionRoutes.length} className={`${TEMPLE_CARD_CLASS} mb-2 grid items-center gap-x-2 gap-y-1.5 rounded-2xl border p-3 text-[11px] font-bold ${fusionRoutes.length>1?'grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]':'grid-cols-[auto_minmax(0,1fr)]'}`}>
                {fusionRoutes.length>1&&<><span/>{fusionRoutes.map(r=><span key={r.key} className="text-right text-[11px] font-black leading-tight text-slate-100">{r.name.map(part=><span key={part} className="inline-block whitespace-nowrap">{part}</span>)}</span>)}</>}
                {routeRow('到達Lv', r=>`Lv.${r.level}`, ()=>'text-[13px] text-pink-300')}
                {routeRow('入る経験値', r=>`+${compactCount(r.gain)}`, ()=>'text-emerald-300')}
                {routeRow('失う経験値', r=>compactCount(r.lost), r=>r.lost>0?'text-amber-300':'text-slate-300')}
                {fusionRoutes.length>1&&routeRow('プシュケー', r=>r.psyche>0?`${r.psyche.toLocaleString()}個`:'なし', r=>r.psyche>breakthroughPlan.psycheHave?'text-red-300':'text-fuchsia-300')}
                {routeRow('使うダイヤ', r=>compactCount(r.diamond), r=>r.left<0?'text-red-300':'text-amber-300')}
                <span className="text-slate-400">合体後ダイヤ残高</span>{fusionRoutes.map(r=><span key={r.key} className={`text-right font-black tabular-nums ${r.left<0?'text-red-300':'text-emerald-300'}`}>{r.left<0?`あと${compactCount(-r.left)}必要`:compactCount(r.left)}</span>)}
                {breakMissingXp>0&&<span data-fusion-break-missing className="col-span-full mt-1 rounded-lg bg-amber-950/40 px-2 py-1.5 leading-relaxed text-amber-200" style={JA_WRAP_STYLE}>{jaWrap(`「限界突破して合体」は、上限の次の Lv.${mainCap+1} に届くと選べます（あと ${breakMissingXp.toLocaleString()} XP）`)}</span>}
              </div>
              <div className={`${TEMPLE_CARD_CLASS} mb-2 rounded-2xl border p-3`}>
                <div className="text-[13px] font-black text-slate-100 mb-2">{breakthroughPlan.count>0?'通常合体':'合体'}後の「{main.name}」</div>
                <div className="grid grid-cols-3 items-center gap-1 mb-2">
                  <div className="text-center">
                    <div className="text-[10px] text-slate-400 font-bold">いま</div>
                    <div className="text-[15px] font-mono font-black text-slate-300">絆Lv.{mainLvl.level}</div>
                  </div>
                  <div className="text-center text-slate-400 text-[14px] font-black">→</div>
                  <div className="text-center">
                    <div className="text-[10px] text-pink-400 font-bold">合体後</div>
                    <div className="text-[15px] font-mono font-black text-pink-300">絆Lv.{afterLvl.level}</div>
                    <div className="text-[10px] text-slate-400 font-bold">上限 Lv.{mainCap}{fusionInheritSoulRank&&soulInheritancePreview.eligible?'（魂格継承後）':''}</div>
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">絆レベル</span><span className={`font-black ${gainedLevels>0?'text-pink-300':'text-slate-400'}`}>{gainedLevels>0?`+${gainedLevels}`:'変化なし'}</span></div>
                  <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">絆経験値</span><span className="text-white font-black">{(main.bondXp||0).toLocaleString()} → {afterXp.toLocaleString()} XP</span></div>
                  <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">次のレベルまで</span><span className="text-slate-300 font-black">{afterLvl.xpIntoLevel.toLocaleString()} / {afterLvl.xpForNext.toLocaleString()} XP</span></div>
                  <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">強化ポイント</span><span className={`font-black ${gainedLevelPoints+reincarnateTransfer.points>0?'text-amber-300':'text-slate-400'}`}>{mainPointsNow} → {mainPointsNow + gainedLevelPoints + reincarnateTransfer.points}{gainedLevelPoints+reincarnateTransfer.points>0&&<span className="text-amber-200"> (+{gainedLevelPoints+reincarnateTransfer.points})</span>}</span></div>
                </div>
                {gainedLevels===0&&wastedXp===0&&<div className="text-[10px] text-slate-400 leading-relaxed mt-2">※ 絆経験値は加算されますが、次のレベルには届きません(強化ポイントは増えません)</div>}
                {/* 主のレベル上限を超えるぶんは入らない。押す前に分かるようにしておく */}
                {wastedXp>0&&<div className="text-[11px] text-amber-200 leading-relaxed mt-2 bg-amber-950/40 border border-amber-500/60 rounded-xl px-3 py-2">
                  <b className="text-amber-300">この合体ではLv上限を超える経験値を獲得します</b><br/>
                  通常合体では、超過する {wastedXp.toLocaleString()} XP は失われます。
                </div>}
              </div>
              {breakthroughPlan.count>0&&<div className={`${TEMPLE_CARD_CLASS} mb-2 rounded-2xl border p-3 space-y-1`}>
                <div className="flex justify-between text-[12px] font-black text-violet-200"><span>限界突破して合体すると</span><span>Lv.{Math.min(breakthroughPlan.plannedLevel,breakthroughPlan.levelCap)}（上限 Lv.{breakthroughPlan.levelCap}）</span></div>
                <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">現在のLv上限</span><span>Lv.{mainCap}</span></div>
                <div className="flex justify-between text-[12px] font-black"><span className="text-slate-300">必要な限界突破</span><span className="text-violet-300">×{breakthroughPlan.count}</span></div>
                <div className={`flex justify-between text-[11px] font-bold ${breakthroughPlan.psycheShortage?'text-red-300':'text-fuchsia-300'}`}><span>虹のプシュケー</span><span>{breakthroughPlan.psycheHave.toLocaleString()} / {breakthroughPlan.psycheCost.toLocaleString()}{breakthroughPlan.psycheShortage?`（あと${breakthroughPlan.psycheShortage.toLocaleString()}個）`:''}</span></div>
                <div className="flex justify-between text-[11px] font-bold text-amber-300"><span>限界突破のダイヤ</span><span>{breakthroughDiamondCost.toLocaleString()}</span></div>
                {breakthroughPlan.diamondCosts.length>1&&<div className="text-right text-[10px] text-slate-400">{breakthroughPlan.diamondCosts.map(value=>value.toLocaleString()).join(' + ')}</div>}
                {!breakthroughPlan.canReceiveAll&&<div className="text-[11px] text-red-300 font-black">最大上限Lv.{MAX_MASU_LEVEL_CAP}でも全XPは受け取れません。</div>}
                {breakthroughPlan.canReceiveAll&&breakthroughPlan.wastedXp>0&&<div data-fusion-break-wasted className="text-[11px] text-amber-300 font-black" style={JA_WRAP_STYLE}>{jaWrap(`限界突破しても ${breakthroughPlan.wastedXp.toLocaleString()} XP は入りません（上限Lvに届くため）`)}</div>}
                <div className="text-[10px] leading-relaxed text-slate-400">限界突破分の固有技ポイントは「あとで決める」として保持されます。</div>
              </div>}
              <div className={`${SCREEN_PANEL_CLASS} ${TEMPLE_CARD_CLASS} mb-2 space-y-1.5`}>
                <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">副の数</span><span className="text-violet-300 font-black">{selectedSubs.length}体</span></div>
                <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">合計獲得予定XP</span><span className="text-pink-300 font-black">{subXp.toLocaleString()} XP</span></div>
                <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">転生育成ボーナス</span><span className="text-amber-300 font-black">{reincarnateTransfer.count}回分 / +{reincarnateTransfer.points}P</span></div>
                {reincarnateTransfer.count>0&&<div className="text-[10px] leading-relaxed text-slate-400">{selectedSubs.length===1?`副自身 ${normalizeMasuProgression(sub).reincarnateCount}回＋継承済み ${inheritedReincarnateCountOf(sub)}回分を全量継承します`:`選択した副${selectedSubs.length}体の転生由来分を全て累積します`}</div>}
                <div className="pt-2 border-t border-white/10 text-[11px] font-black text-violet-200 tracking-wider">ダイヤの内訳</div>
                <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">所持ダイヤ</span><span className="text-white font-black">{Math.max(0, Math.floor(Number(gold)||0)).toLocaleString()}</span></div>
                {fusionInheritSoulRank&&soulInheritancePreview.eligible&&<>
                  <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">魂格継承ダイヤ</span><span className="text-sky-300 font-black">{soulDiamondCost.toLocaleString()}</span></div>
                  <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">勇者の証</span><span className={soulProofShortage?'text-red-300 font-black':'text-sky-200 font-black'}>{ownedItemCount(ownedItems,HERO_PROOF_ITEM_ID)} / {soulHeroProofCost}{soulProofShortage?`（あと${soulProofShortage}）`:''}</span></div>
                </>}
                <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">継承する固有技数</span><span className="text-amber-300 font-black">{inheritancePlan.inheritCount}個</span></div>
                <div className="flex justify-between gap-2 text-[11px] font-bold"><span className="text-slate-400 shrink-0">継承対象</span><span className="text-amber-200 font-black text-right">{inheritancePlan.inheritedEntries.length?inheritancePlan.inheritedEntries.map(entry=>`${entry.sub.name}「${entry.chosen?.unique?.name||entry.subBase.unique.name}」`).join('、'):'なし'}</span></div>
                <div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">固有技継承ダイヤ合計</span><span className="text-amber-300 font-black">{inheritCost.toLocaleString()}</span></div>
                {breakthroughPlan.count>0&&<div className="flex justify-between text-[11px] font-bold"><span className="text-slate-400">限界突破 ×{breakthroughPlan.count}</span><span className="text-amber-300 font-black">{breakthroughDiamondCost.toLocaleString()}</span></div>}
              </div>
              <div className="space-y-2 mb-2">
                {/* 副1体ごとに、引き継ぐ技を1つ選ぶ(副の自前の技+副が前に引き継いだ技・いちばん上は「引き継がない」)。
                    Lv とオリジナル強化も一緒に移る。主と同じ系統の技は灰色で選べない(2026-11-07 社長) */}
                {inheritancePlan.entries.map(entry=>{
                  const selected = fusionInheritUniqueIds.includes(entry.sub.id);
                  const pick = (key) => {
                    if (key == null) { setFusionInheritUniqueIds(prev=>prev.filter(id=>id!==entry.sub.id)); return; }
                    setFusionInheritSkillKeys(prev=>({ ...prev, [entry.sub.id]:key }));
                    setFusionInheritUniqueIds(prev=>prev.includes(entry.sub.id)?prev:[...prev,entry.sub.id]);
                  };
                  const subNormalized = normalizeMasuProgression(entry.sub);
                  const unusedPoints = subNormalized.uniqueSkillPoints;
                  const lostTranscend = subNormalized.transcendPoints + transcendSpentPoints(subNormalized); // 未使用 + 超越強化に使った分
                  const lostCrystals = normalizeSoulBonusPoints(entry.sub.soulBonusPoints);
                  const radio = (on) => <span className={`shrink-0 mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center ${on?'border-amber-400':'border-slate-500'}`}>{on&&<span className="w-2.5 h-2.5 rounded-full bg-amber-400"/>}</span>;
                  return <div key={entry.sub.id} data-fusion-inherit-pick className={`${TEMPLE_CARD_CLASS} rounded-2xl border p-3 space-y-1.5`}>
                    <div className="text-[12px] font-black text-white">{entry.sub.name} から引き継ぐ技を選ぶ</div>
                    <div className="text-[10px] font-bold text-slate-400">1つだけ選べます(副1体につき1つ・{FUSION_INHERIT_COST.toLocaleString()}ダイヤ)</div>
                    {!entry.eligible && <div className="text-[10px] leading-relaxed text-slate-400 font-bold">絆Lv{FUSION_INHERIT_MIN_SUB_LEVEL}以上と継承可能な固有技が必要です</div>}
                    {entry.eligible && <>
                      <button type="button" role="radio" aria-checked={!selected} onClick={()=>pick(null)} className={`w-full min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-xl border text-left active:scale-[0.99] ${!selected?'bg-slate-800/80 border-slate-400/60':'bg-slate-900 border-white/10'}`}>{radio(!selected)}<span className="text-[12px] font-black text-white">引き継がない</span></button>
                      {entry.options.map(option=>{
                        const on = selected && entry.chosenKey===option.key;
                        const summary = uniqueBoostSummaryText(option.boosts);
                        const name = uniqueSkillAtLevel(option.unique, option.level)?.name || option.unique?.name || '固有技';
                        return <button key={option.key} type="button" role="radio" aria-checked={on} data-fusion-inherit-option={option.key} disabled={option.duplicate} onClick={()=>pick(option.key)}
                          className={`w-full min-h-[44px] flex items-start gap-2 px-3 py-2 rounded-xl border text-left active:scale-[0.99] disabled:opacity-50 ${on?'bg-amber-950/50 border-amber-400/80':'bg-slate-900 border-white/10'}`}>
                          {radio(on)}
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2"><span className="min-w-0 truncate text-[12px] font-black text-white">{name}</span><span className="shrink-0 text-[10px] font-mono font-black text-amber-300">Lv.{option.level}</span></span>
                            <span className="block text-[10px] font-bold text-indigo-300">{option.own?'自前':`引き継ぎ${option.unique?.sourceMasuName?`(${option.unique.sourceMasuName})`:''}`}</span>
                            {option.duplicate
                              ? <span className="block text-[10px] font-bold text-rose-300/80">同じ系統の固有技を主がすでに持っています</span>
                              : <span className="block text-[10px] font-bold text-amber-200">オリジナル強化:{summary || (option.level>=MAX_UNIQUE_SKILL_LEVEL?'なし':`なし(Lv.${MAX_UNIQUE_SKILL_LEVEL} から積めます)`)}</span>}
                          </span>
                        </button>;
                      })}
                      {selected && entry.inherited && <div className="rounded-lg bg-amber-900/30 px-2 py-1.5 text-[11px] font-black text-amber-200">Lv とオリジナル強化も一緒に引き継ぎます</div>}
                      {selected && !entry.inherited && <div className="rounded-lg bg-slate-800/60 px-2 py-1.5 text-[10px] font-bold text-slate-300">選んだ技は同じ系統の固有技が主または先の副から継承されるため、引き継ぎません(費用もかかりません)</div>}
                    </>}
                    {unusedPoints>0 && <div className="rounded-lg bg-rose-950/40 px-2 py-1.5 text-[11px] font-black text-rose-300">副の未使用固有技P {unusedPoints.toLocaleString()} は消えます</div>}
                    {lostTranscend>0 && <div data-fusion-lost-transcend className="rounded-lg bg-rose-950/40 px-2 py-1.5 text-[11px] font-black text-rose-300" style={JA_WRAP_STYLE}>{jaWrap(`副の超越P ${lostTranscend.toLocaleString()}（超越強化に使った分も）は消えます`)}</div>}
                    {lostCrystals>0 && <div data-fusion-lost-crystals className="rounded-lg bg-rose-950/40 px-2 py-1.5 text-[11px] font-black text-rose-300" style={JA_WRAP_STYLE}>{jaWrap(`副に使った魂格の結晶 ${lostCrystals.toLocaleString()}個は消えます`)}<span className="block text-[10px] font-bold text-rose-200/90">{jaWrap('先に「魂格再編の書」を使うと、結晶を持ち物へ戻せます')}</span></div>}
                  </div>;
                })}
              </div>
              <p className="mb-2 text-center text-[11px] font-black leading-relaxed text-red-300">合体すると{selectedSubs.length===1?`副の「${sub.name}」`:`選択した副${selectedSubs.length}体`}はいなくなります。この操作は取り消せません。</p>
            </div>
            <div className={`grid grid-cols-1 gap-2 ${SCREEN_FOOTER_CLASS}`}>
            {breakthroughPlan.count>0&&<button onClick={async()=>{
              if (diamondShortage || soulProofShortage || !breakthroughPlan.canAfford) return;
              const result = await executeMasuFusion(true);
              if (!result) return;
              setFusionResultData(result); setFusionStep('anim'); if (!homeRefreshOn()) Audio_.se.fusion();
            }} disabled={!!diamondShortage||!!soulProofShortage||!breakthroughPlan.canAfford||fusionProcessingRef.current} className="mhg-plate wide w-full min-h-[52px] py-2 leading-tight"><span>限界突破 ×{breakthroughPlan.count} して合体<span className="mt-1 block text-[10px] font-bold opacity-80">Lv.{fusionRoutes[1].level} ・ {totalDiamondCost.toLocaleString()}ダイヤ消費 → 残り{Math.max(0, diamondAfter).toLocaleString()}</span></span></button>}
            <button onClick={async()=>{
              if (!canAfford) return;
              const result = await executeMasuFusion(false);
              if (!result) return;
              setFusionResultData(result);
              setFusionStep('anim');
              if (!homeRefreshOn()) Audio_.se.fusion(); // 新しい演出は、自分で音を重ねる(43-rite-fx.jsx の RITE_SOUNDS)
            }} disabled={!canAfford||fusionProcessingRef.current} className={`mhg-plate wide${breakthroughPlan.count>0?' thin':''} w-full min-h-[52px] py-2 leading-tight`}><span>{breakthroughPlan.count>0?'通常合体':'合体する'}<span className="mt-1 block text-[10px] font-bold opacity-80">Lv.{afterLvl.level} ・ {normalTotalDiamondCost.toLocaleString()}ダイヤ消費{fusionInheritSoulRank&&soulHeroProofCost>0?` + 証${soulHeroProofCost}`:''} → 残り{Math.max(0, normalDiamondAfter).toLocaleString()}</span></span></button>
            </div>
          </div>
        );
      }

      // 新しい見た目(印 homeRefreshOn): 演出と結果を1つの画面で続けて出す。どちらの段でも同じ部品なので、途中で作り直されない
      if ((fusionStep==='anim'||fusionStep==='result') && fusionResultData && homeRefreshOn()) return <RefreshFusionRite d={fusionResultData} onClose={continueFusionFlow}/>;

      if (fusionStep==='anim') {
        const d = fusionResultData;
        if (!d) return null;
        return (
          <div className="fixed inset-0 flex items-center justify-center" style={{position:'fixed',inset:0,backgroundColor:'rgba(2,6,23,0.97)',zIndex:32000,overflow:'hidden'}}>
            {fusionAnimPhase>=3&&(<div className="absolute inset-0" style={{animation:'fusionFlashFade 700ms ease-out forwards'}}></div>)}
            <div className="flex items-center justify-center gap-6 relative">
              <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-violet-400 shadow-[0_0_30px_rgba(167,139,250,0.6)] bg-slate-900" style={{animation: fusionAnimPhase===1?'fusionSlideInLeft 700ms ease-out forwards':fusionAnimPhase>=2?'fusionMergeShake 600ms ease-in-out':'none'}}>
                {d.mainIconUrl?(<DyedMonsterImage baseId={d.mainBaseId} src={d.mainIconUrl} alt={d.mainName} masuColors={d.mainColors} className="w-full h-full object-cover"/>):(<div className="w-full h-full flex items-center justify-center text-5xl">{d.mainEmoji}</div>)}
              </div>
              <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-slate-400 shadow-[0_0_30px_rgba(148,163,184,0.5)] bg-slate-900" style={{animation: fusionAnimPhase===1?'fusionSlideInRight 700ms ease-out forwards':fusionAnimPhase>=2?'fusionMergeShake 600ms ease-in-out':'none'}}>
                {d.subIconUrl?(<DyedMonsterImage baseId={d.subBaseId} src={d.subIconUrl} alt={d.subName} masuColors={d.subColors} className="w-full h-full object-cover"/>):(<div className="w-full h-full flex items-center justify-center text-5xl">{d.subEmoji}</div>)}
              </div>
              {fusionAnimPhase>=3&&(
                <div className="absolute left-1/2 top-1/2 rounded-full bg-white" style={{width:'40px',height:'40px',marginLeft:'-20px',marginTop:'-20px',animation:'fusionFlashBurst 700ms ease-out forwards'}}></div>
              )}
            </div>
          </div>
        );
      }

      // result
      const d = fusionResultData;
      if (!d) { resetFusionFlow(); return null; }
      const pctAfter = Math.max(0,Math.min(100,(d.after.xpIntoLevel/Math.max(1,d.after.xpForNext))*100));
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center p-6" style={{position:'fixed',inset:0,paddingTop:'max(24px, env(safe-area-inset-top))',paddingBottom:'max(24px, env(safe-area-inset-bottom))',backgroundColor:'rgba(2,6,23,0.97)',zIndex:32000}}>
          <Sparkles size={32} className="text-amber-300 mb-2"/>
          <h2 className="text-xl font-black italic text-white mb-1">合体完了！</h2>
          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.5)] mb-3 bg-slate-900">
            {d.mainIconUrl?(<DyedMonsterImage baseId={d.mainBaseId} src={d.mainIconUrl} alt={d.mainName} masuColors={d.mainColors} className="w-full h-full object-cover"/>):(<div className="w-full h-full flex items-center justify-center text-5xl">{d.mainEmoji}</div>)}
          </div>
          <div className="text-sm font-black text-white text-center mb-3">{d.mainName}が{d.subCount>1?`副${d.subCount}体を合体し、`:<>「{d.subName}」の</>}絆経験値<span className="text-pink-300"> {d.gainedXp.toLocaleString()} XP</span>を受け継いだ！</div>
          <div className="w-full max-w-xs bg-slate-900/70 border border-pink-500/60 rounded-2xl p-3 mb-2">
            <div className="flex justify-between text-[11px] text-pink-300 font-black mb-1"><span>絆Lv.{d.before.level}</span><span>→</span><span>絆Lv.{d.after.level}</span></div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-pink-500/20"><div className="h-full bg-gradient-to-r from-pink-500 to-rose-400" style={{width:`${pctAfter}%`}}></div></div>
            {d.gainedLevels>0&&<div className="text-[11px] text-emerald-400 font-black text-center mt-1.5">絆レベルが{d.gainedLevels}上がった！</div>}
          </div>
          {d.soulRankInherited&&(<div data-soul-rank-inherit-result className="text-[11px] leading-relaxed text-sky-200 font-black bg-sky-950/50 border border-sky-500/60 rounded-xl px-3 py-2 mb-2">魂格を継承しました：{d.soulRankFromStage>0?`魂格${['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][d.soulRankFromStage]}`:'魂格なし'} → 魂格{['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][d.soulRankToStage]}<br/><span className="text-[10px] text-slate-400">追加 {d.soulRankDiamondCost.toLocaleString()}ダイヤ / 勇者の証{d.soulRankHeroProofCost}</span></div>)}
          {d.inherited&&(<div className="text-[11px] leading-relaxed text-amber-300 font-black bg-amber-950/50 border border-amber-500/60 rounded-xl px-3 py-2 mb-2">「{d.subName}」の固有技を継承データとして記録しました</div>)}
          {d.inheritedReincarnateCount>0&&(<div className="text-[11px] leading-relaxed text-amber-200 font-black bg-amber-950/50 border border-amber-500/60 rounded-xl px-3 py-2 mb-2">転生育成ボーナス {d.inheritedReincarnateCount}回分（強化ポイント +{d.inheritedReincarnatePoints}）を継承しました</div>)}
          <div className="text-[11px] text-slate-400 font-bold mb-4">ダイヤを{d.cost.toLocaleString()}消費しました</div>
          <button onClick={continueFusionFlow} className="mh-button mh-button-primary w-full max-w-xs min-h-[52px] bg-violet-600 text-white py-3.5 rounded-xl font-black text-sm shadow-lg active:scale-95">閉じる</button>
        </div>
      );
    
}
