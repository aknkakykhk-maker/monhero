// ==== 画面: 神殿のお布施(MASU_OFFERING) ====
//
// ダイヤを払って、選んだマスモンへ直接絆経験値を与える画面。
// ダイヤと経験値の割合はトレーニングチケットと同じ(100ダイヤ=15EXP)。
// 「ダイヤ指定」「レベル指定」「転生」の3つの頼み方があり、見積もりと実行は
// どちらも buildMasuOffering(11-masu-progression.jsx)1本で計算する。
//
// 【この画面ならではの注意】
// ・保存は一切していない。個体・ダイヤ・プシュケーの更新は MonsterHeroGame 側の
//   executeMasuOffering が担う(実行時に最新の所持数で計算し直す)
// ・状態(選んだ子・頼み方・入力)は画面の中に持つ。画面を出るたびに白紙へ戻ってよい

const OFFERING_TAB_LABELS = Object.freeze({ diamonds:'ダイヤ指定', levels:'レベル指定', reincarnate:'転生' });
const OFFERING_DIAMOND_STEPS = Object.freeze([100, 1000, 10000, 100000]);
const OFFERING_LEVEL_STEPS = Object.freeze([1, 10, 100]);

function MasuOfferingScreen({
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, buildUnifiedMonsterEntries, executeMasuOffering,
  gold, introVisible = false, lockedIds = [], masuMons, monsterDisplayFlags, monsterEntryMatchesDisplayFlags, monsterEntryMatchesLineage,
  monsterRosterIds, onBackToTemple, onDismissIntro, ownedItems, renderMonsterCardBody, renderMonsterSortFilterBar, renderScreenNote,
  sortMonsterEntries,
}) {
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('diamonds');
  const [diamondText, setDiamondText] = useState('');
  const [levels, setLevels] = useState(1);
  const [times, setTimes] = useState(1);
  const [autoBreak, setAutoBreak] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [fx, setFx] = useState(null);
  const countGuard = useCountGuard();
  const selected = masuMons.find(m=>String(m.id)===String(selectedId)) || null;

  const resetInputs = () => { setMode('diamonds'); setDiamondText(''); setLevels(1); setTimes(1); setError(''); setDone(null); setConfirmOpen(false); };
  const pick = (id) => { resetInputs(); setSelectedId(id); };

  // 上限まで頼んだときの見積もり(MAXの値になる)。入力のたびに数え直す必要はないので個体と所持が変わったときだけ
  const limits = useMemo(()=>{
    if (!selected) return { maxLevels:0, maxTimes:0, maxDiamonds:0, levelStop:'none' };
    const common = { masu:selected, gold, ownedItems, lockedIds, autoBreakthrough:autoBreak };
    const lv = buildMasuOffering({ ...common, mode:'levels', amount:SOUL_RANK_LEVEL_CAP });
    const rt = buildMasuOffering({ ...common, mode:'reincarnate', amount:OFFERING_MAX_REINCARNATIONS });
    return { maxLevels:Math.max(0, lv.toLevel-lv.fromLevel), maxTimes:rt.reincarnations, maxDiamonds:donationDiamondValue(gold), levelStop:lv.stopReason };
  }, [selected, gold, ownedItems, lockedIds, autoBreak]);

  // 打った文字から数を読む。全角数字は半角へ、小数点から先は切り捨て、桁区切りのカンマ・マイナス・ほかの文字は無視(2026-11-07)
  const diamondDigits = String(diamondText).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).split(/[.．。]/)[0].replace(/[^0-9]/g,'');
  const diamondAmount = Math.min(limits.maxDiamonds, Math.max(0, parseInt(diamondDigits,10) || 0));
  const amount = mode==='diamonds' ? diamondAmount : mode==='levels' ? Math.min(levels, limits.maxLevels) : Math.min(times, limits.maxTimes);
  // 見積もりに使う数。レベル・回数の欄が空・0 のあいだは0として出す(マーケットの数の欄と同じ。社長 r1226-028)
  const quoted = mode!=='diamonds' && countGuard.short ? 0 : amount;
  const plan = useMemo(()=>selected ? buildMasuOffering({ masu:selected, gold, ownedItems, lockedIds, mode, amount:quoted, autoBreakthrough:autoBreak }) : null,
    [selected, gold, ownedItems, lockedIds, mode, quoted, autoBreak]);

  const run = async () => {
    if (busy || !plan?.ok) return;
    setBusy(true); setError(''); setConfirmOpen(false);
    try {
      const res = await executeMasuOffering({ masuId:selected.id, mode, amount, autoBreakthrough:autoBreak });
      if (res?.ok) {
        const base = ALL_PLAYER_MONSTERS[selected.baseId];
        setFx({ plan:res.plan, baseId:selected.baseId, name:selected.name, colors:getMasuColors(selected), src:base?.iconUrl });
        setDiamondText('');
      }
      else setError(res?.error || 'お布施を保存できませんでした。もう1度お試しください。');
    } finally { setBusy(false); }
  };
  const needsConfirm = !!plan && (plan.breakthroughs>0 || plan.reincarnations>0);
  // 「転生」を頼んだのに1回も転生できないとき、途中までの経験値だけにダイヤを使い切らないよう、押せなくする
  const cannotReincarnate = mode==='reincarnate' && !!plan && plan.reincarnations<=0 && !countGuard.short;
  // 「レベル指定」で1つも上げられないとき。前は「+1 → Lv.2」と「MAX（+0レベル）」が並んでいた(2026-12-26)
  const cannotLevel = mode==='levels' && !!selected && limits.maxLevels<=0;
  const cannotLevelText = ({ funds:'ダイヤが足りないため、レベルを上げられません', psyche:'虹のプシュケーが足りないため、レベルを上げられません', cap:'レベル上限に届いているため、レベルを上げられません（「上限に届いたら限界突破も続ける」を入れると進めます）' })[limits.levelStop] || 'これ以上はレベルを上げられません';

  if (!selected) {
    const entries = sortMonsterEntries(buildUnifiedMonsterEntries([],masuMons,monsterRosterIds)).filter(e=>e.type==='masu'&&monsterEntryMatchesDisplayFlags(e,monsterDisplayFlags)&&monsterEntryMatchesLineage(e));
    return <div data-mh-screen className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="お布施" accent="text-violet-300" onBack={onBackToTemple} backLabel="神殿へ戻る"/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="offering" compact collapseKey="temple:offering"/></div>
      <TempleBand plate={<span><Gem size={12} aria-hidden="true"/>所持ダイヤ <b>{gold.toLocaleString()}</b></span>}/>
      {/* 横持ちの背の低い画面では、この札が大きくて左の列の並べ替えの札が画面の下へ押し出されていた(2026-10-27 ジン部長の見回り)。
          その画面だけ「わかった」を題名の横へ小さく置き、手順の字と行の間を詰める。縦の画面は変えない */}
      {introVisible&&<div data-offering-intro className="shrink-0 mb-2 rounded-xl border border-violet-400/40 bg-violet-950/50 p-3 [@media(orientation:landscape)_and_(max-height:520px)]:p-2 [@media(orientation:landscape)_and_(max-height:520px)]:mb-1.5">
        <div className="flex items-center justify-between gap-2"><div className="text-[11px] font-black text-violet-200">お布施の使い方</div>
          <button type="button" onClick={onDismissIntro} className="mh-button mh-button-secondary hidden [@media(orientation:landscape)_and_(max-height:520px)]:block min-h-[32px] shrink-0 rounded-lg border border-white/20 bg-slate-900 px-3 text-[11px] font-black active:scale-[.98]">分かった</button></div>
        <ol className="mt-1 list-decimal space-y-0.5 pl-4 text-[10px] font-bold leading-relaxed text-slate-300 [@media(orientation:landscape)_and_(max-height:520px)]:mt-0.5 [@media(orientation:landscape)_and_(max-height:520px)]:space-y-0 [@media(orientation:landscape)_and_(max-height:520px)]:text-[9px] [@media(orientation:landscape)_and_(max-height:520px)]:leading-snug"><li>お布施をするマスモンを選びます。</li><li>「ダイヤ指定」「レベル指定」「転生」から頼み方を選びます。</li><li>見積もりを見て「お布施する」を押します。</li></ol>
        <button type="button" onClick={onDismissIntro} className="mh-button mh-button-secondary mt-2 min-h-[44px] w-full rounded-xl border border-white/20 bg-slate-900 text-xs font-black active:scale-[.98] [@media(orientation:landscape)_and_(max-height:520px)]:hidden">分かった</button>
      </div>}
      {renderScreenNote('offering','ダイヤで絆経験値を直接あげられます',['ダイヤと経験値の割合はトレーニングチケットと同じです（100ダイヤ＝経験値15）。','上限に届いたら限界突破、Lv.100になったら転生まで続けて行えます。'])}
      {renderMonsterSortFilterBar({singleType:true})}
      <div className={SCREEN_LIST_CLASS}>{entries.length===0?<ScreenEmpty emoji="🙏" lines={masuMons.length===0?['まだマスモンがいません。','勇者モンでランを終えると登録できます。']:['表示できるマスモンがいません。','並べ替え・絞り込みの設定を見直してください。']}/>:
        <div className="grid grid-cols-3 gap-2 pb-3">{entries.map(({masu})=>{const base=ALL_PLAYER_MONSTERS[masu.baseId];if(!base)return null;
          return <button key={masu.id} onClick={()=>pick(masu.id)} style={MONSTER_CARD_STYLE} className={`${MONSTER_CARD_CLASS} ${templeMonCard()}`}>{renderMonsterCardBody({masu,base,status:<ReincarnateBadge count={masu.reincarnateCount} className="is-inline"/>})}</button>;})}</div>}</div>
    </div>;
  }

  const normalized = normalizeMasuProgression(selected);
  const base = ALL_PLAYER_MONSTERS[selected.baseId];
  const lvl = masuBondLevelInfo(selected);
  const psyche = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const stepBtn = 'mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 text-[12px] font-black active:scale-95 disabled:opacity-30';
  const fmt = (n) => Number(n || 0).toLocaleString();
  const row = (label, value, cls='text-slate-200') => <div className="flex flex-wrap justify-between gap-x-2 gap-y-0.5 text-[11px] font-bold"><span className="text-slate-400">{label}</span><span className={`min-w-0 ml-auto text-right font-mono font-black ${cls}`}>{value}</span></div>;
  // 長い金額は見出しの下へ。「プシュケー」と個数の組を途中で折らない。
  const resources = (diamonds, amount, sep) => <><span className="inline-block">{fmt(diamonds)} ダイヤ</span>{amount != null && <><wbr/><span className="inline-block">{sep} プシュケー{fmt(amount)}個</span></>}</>;

  return <div data-mh-screen data-mh-offering className={SCREEN_SHELL_CLASS}>
    <ScreenHead title="お布施" accent="text-violet-300" onBack={()=>{setSelectedId(null);resetInputs();}} backLabel="お布施の一覧へ戻る" disabled={busy||!!fx}/>
    {homeRefreshOn()&&base&&<RefreshTempleHead masu={selected} base={base} sub={<><span className="whitespace-nowrap">限界突破 {normalized.rebirthCount}回</span> ・ <span className="whitespace-nowrap">転生 {normalized.reincarnateCount}回</span></>} bigLabel={`絆Lv(上限 ${normalized.levelCap})`} big={plan?.ok&&plan.toLevel>lvl.level?<>{lvl.level}<i>▶</i>{plan.toLevel}</>:lvl.level} chips={[['ダイヤ',fmt(gold)],['プシュケー',fmt(psyche)]]}/>}
    <div className={`${SCREEN_LIST_CLASS} space-y-3 pb-2`}>
      {/* 2026-12-06 r1206-003: 紺の札に 64px の丸い顔だったのを、神殿の絵の帯の左にモンスターを立たせ、名前・Lv・回数は石の札へ */}
      {!homeRefreshOn()&&<TempleBand mon={<DyedMonsterImage baseId={selected.baseId} src={base?.imgUrl||base?.iconUrl} alt={selected.name} masuColors={getMasuColors(selected)}/>}
        plate={<><span><b>{selected.name}</b></span><span>絆Lv.<b>{lvl.level}</b> / 上限Lv.{normalized.levelCap}</span><span>限界突破 {normalized.rebirthCount}回 ・ 転生 {normalized.reincarnateCount}回</span></>}/>}
      {!homeRefreshOn()&&<div className="grid grid-cols-2 gap-2">
        <div className={SCREEN_PANEL_FLAT_CLASS}><div className="text-[10px] font-bold text-slate-400">所持ダイヤ</div><div className="flex items-center gap-1 font-mono font-black text-amber-300"><Gem size={13}/>{fmt(gold)}</div></div>
        <div className={SCREEN_PANEL_FLAT_CLASS}><div className="text-[10px] font-bold text-slate-400">虹のプシュケー</div><div className="font-mono font-black text-violet-200">{fmt(psyche)}個</div></div>
      </div>}

      <div className="grid grid-cols-3 gap-1.5" role="tablist">
        {OFFERING_MODES.map(key=><button key={key} role="tab" aria-selected={mode===key} onClick={()=>{setMode(key);setError('');countGuard.onShort(false);}} className={`min-h-[44px] rounded-xl text-xs font-black active:scale-95 ${mode===key?'bg-violet-600 text-white':'bg-slate-900 border border-slate-700 text-slate-300'}`}>{OFFERING_TAB_LABELS[key]}</button>)}
      </div>

      <div className="mh-panel rounded-2xl border border-white/10 bg-slate-900/70 p-3 space-y-2">
        {mode==='diamonds'&&<>
          <div className="text-[11px] font-black text-slate-300">使うダイヤ（自由に入力できます）</div>
          <input type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" autoComplete="off" data-offering-diamond-input aria-label="お布施に使うダイヤ" value={diamondText===''?'':diamondAmount.toLocaleString()} placeholder="0" onChange={e=>setDiamondText(e.target.value)} className="w-full min-h-[48px] rounded-xl border border-slate-600 bg-black/50 p-3 text-right font-mono text-lg font-black text-white outline-none focus:border-violet-300"/>
          {/* 320 幅で「+100,000」が枠の端まで届いていた(2026-10-27 ダメダシの見回り)。狭い幅だけ、字を少し小さく・横の余白を詰める */}
          <div className="flex flex-wrap gap-1.5">{OFFERING_DIAMOND_STEPS.map(step=><button key={step} className={`${stepBtn} grow whitespace-nowrap px-1 max-[359px]:text-[11px] max-[359px]:tracking-tight`} disabled={diamondAmount>=limits.maxDiamonds} onClick={()=>setDiamondText(String(Math.min(limits.maxDiamonds, diamondAmount+step)))}>+{fmt(step)}</button>)}</div>
          <div className="grid grid-cols-2 gap-1.5"><button className={stepBtn} onClick={()=>setDiamondText('')}>クリア</button><button className={stepBtn} disabled={limits.maxDiamonds<=0} onClick={()=>setDiamondText(String(limits.maxDiamonds))}>MAX（{fmt(limits.maxDiamonds)}）</button></div>
        </>}
        {mode==='levels'&&<>
          <div className="text-[11px] font-black text-slate-300">上げるレベル（いまのLvから）</div>
          {/* レベル数・回数は直接打ち込める(2026-10-20 社長「個数系のやつは基本的に直接入力があったほうがいいね」) */}
          <div className="flex items-center justify-center gap-1.5 font-mono text-2xl font-black text-white">+<CountInput value={amount} max={limits.maxLevels} onChange={setLevels} min={limits.maxLevels>0?1:0} onShort={countGuard.onShort} unit="レベル" label="上げるレベル" className="w-24"/><span className="ml-1 text-sm text-slate-400">→ Lv.{lvl.level+quoted}</span></div>
          {cannotLevel&&<div data-offering-no-level className="rounded-lg bg-red-950/40 p-2 text-center text-[11px] font-black text-red-300" style={JA_WRAP_STYLE}>{jaWrap(cannotLevelText)}</div>}
          <div className="grid grid-cols-6 gap-1.5">
            {[...OFFERING_LEVEL_STEPS].reverse().map(step=><button key={`m${step}`} className={stepBtn} disabled={amount<=1} onClick={()=>setLevels(Math.max(1,amount-step))}>-{step}</button>)}
            {OFFERING_LEVEL_STEPS.map(step=><button key={`p${step}`} className={stepBtn} disabled={amount>=limits.maxLevels} onClick={()=>setLevels(Math.min(limits.maxLevels,amount+step))}>+{step}</button>)}
          </div>
          <button className={`${stepBtn} w-full`} disabled={limits.maxLevels<=0} onClick={()=>setLevels(limits.maxLevels)}>MAX（+{fmt(limits.maxLevels)}レベル）</button>
        </>}
        {mode==='reincarnate'&&<>
          <div className="text-[11px] font-black text-slate-300">転生する回数</div>
          <div className="text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>
            <span className="whitespace-nowrap">Lv.{REINCARNATE_MIN_LEVEL}未満なら、</span><wbr/><span className="whitespace-nowrap">先に経験値を与えます。</span>
            <wbr/><span className="whitespace-nowrap">Lv.{REINCARNATE_MIN_LEVEL}以上で転生し、</span><wbr/>{jaWrap('指定した回数まで繰り返します。')}
            {jaWrap('固有技は「あとで決める」')}<span className="whitespace-nowrap">（固有技ポイント+1）</span>{jaWrap('になります。')}
          </div>
          <div className="flex items-center justify-center gap-1.5 font-mono text-2xl font-black text-white"><CountInput value={amount} max={limits.maxTimes} onChange={setTimes} min={limits.maxTimes>0?1:0} onShort={countGuard.onShort} unit="回" label="転生する回数" className="w-24"/><span className="ml-1 text-sm text-slate-400">回</span></div>
          <div className="grid grid-cols-4 gap-1.5">
            <button className={stepBtn} disabled={amount<=1} onClick={()=>setTimes(Math.max(1,amount-10))}>-10</button>
            <button className={stepBtn} disabled={amount<=1} onClick={()=>setTimes(Math.max(1,amount-1))}>-1</button>
            <button className={stepBtn} disabled={amount>=limits.maxTimes} onClick={()=>setTimes(Math.min(limits.maxTimes,amount+1))}>+1</button>
            <button className={stepBtn} disabled={amount>=limits.maxTimes} onClick={()=>setTimes(Math.min(limits.maxTimes,amount+10))}>+10</button>
          </div>
          <button className={`${stepBtn} w-full`} disabled={limits.maxTimes<=0} onClick={()=>setTimes(limits.maxTimes)}>MAX（{fmt(limits.maxTimes)}回）</button>
        </>}
        {countGuard.note&&mode!=='diamonds'&&<div role="alert" className="rounded-lg bg-red-950/40 p-2 text-center text-[11px] font-black text-red-300">1以上を入れてください</div>}
        <label className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 text-[11px] font-black text-slate-200">
          <input type="checkbox" checked={autoBreak} onChange={e=>setAutoBreak(e.target.checked)} className="h-5 w-5"/>
          <span className="min-w-0 flex-1" style={JA_WRAP_STYLE}>
            {jaWrap('上限に届いたら限界突破も続ける')}
            <small className="block text-[10px] font-bold text-slate-300">
              <span className="whitespace-nowrap">ダイヤ（Lv×{REBIRTH_COST_PER_LEVEL}）と</span><wbr/><span className="whitespace-nowrap">虹のプシュケーを消費</span>
              <span className="block">{jaWrap('固有技はポイントとして残します')}</span>
            </small>
          </span>
        </label>
      </div>

      {plan&&<div className="mh-panel rounded-2xl border border-violet-400/30 bg-slate-950/70 p-3 space-y-1.5">
        <div className="text-[11px] font-black text-violet-200">この内容でお布施すると</div>
        {row('絆Lv', `Lv.${plan.fromLevel} → Lv.${plan.toLevel}`, 'text-pink-300')}
        {row('絆経験値', `+${fmt(plan.xpGained)}`, 'text-emerald-300')}
        {plan.gainedPoints>0&&row('強化ポイント', `+${fmt(plan.gainedPoints)}`, 'text-amber-300')}
        {plan.breakthroughs>0&&row('限界突破', `${plan.breakthroughs}回（上限Lv.${plan.fromCap} → ${plan.toCap}）`, 'text-violet-200')}
        {plan.reincarnations>0&&row('転生', `${plan.reincarnations}回`, 'text-violet-200')}
        <div className="my-1 border-t border-white/10"/>
        {row('お布施（経験値ぶん）', `${fmt(plan.xpDiamonds)} ダイヤ`)}
        {plan.breakthroughs>0&&row('限界突破', resources(plan.breakDiamonds, plan.psycheUsed, ' ＋'))}
        {plan.reincarnations>0&&row('転生', `${fmt(plan.reincDiamonds)} ダイヤ`)}
        {row('合計', `${fmt(plan.spent)} ダイヤ`, 'text-amber-300')}
        {row('お布施後の所持', resources(plan.nextGold, plan.psycheUsed>0 ? psyche-plan.psycheUsed : null, ' ／'))}
        {(plan.stopMessage||plan.reason)&&!cannotLevel&&!cannotReincarnate&&<div className="rounded-lg bg-amber-500/10 p-2 text-[10px] font-bold leading-relaxed text-amber-200">{plan.changed?plan.stopMessage:plan.reason}{plan.stopDetail&&plan.stopReason!=='none'?`（${plan.stopDetail}）`:''}</div>}
      </div>}
      {cannotReincarnate&&<div data-offering-no-reincarnate className="rounded-lg bg-red-950/40 p-2 text-center text-[11px] font-black text-red-300">いまのダイヤ・上限では、1回も転生できません</div>}
      {error&&<div className="text-red-300 text-[11px] font-bold">{error}</div>}
    </div>
    <div className={SCREEN_FOOTER_CLASS}>
      <button disabled={(!plan?.ok&&!countGuard.short)||busy||cannotReincarnate||cannotLevel} {...countGuard.press} onClick={countGuard.guard(()=>needsConfirm?setConfirmOpen(true):run())} className="mh-button mh-button-primary w-full min-h-[52px] rounded-2xl bg-violet-600 text-sm font-black active:scale-[.98] disabled:opacity-30">お布施する</button>
    </div>
    {confirmOpen&&plan&&<ConfirmSheet title="この内容でお布施しますか？" message={`${plan.breakthroughs>0?`限界突破 ${plan.breakthroughs}回\n`:''}${plan.reincarnations>0?`転生 ${plan.reincarnations}回（強化の振り直しになります）\n`:''}合計 ${fmt(plan.spent)} ダイヤ${plan.psycheUsed>0?` ・ プシュケー${fmt(plan.psycheUsed)}個`:''} を使います。\n元には戻せません。`} confirmLabel="お布施する" onConfirm={run} onCancel={()=>setConfirmOpen(false)}/>}
    {fx&&<MasuOfferingAnimation fx={fx} onFinish={()=>{if(!homeRefreshOn())setDone(fx.plan);setFx(null);}}/>}
    {done&&!fx&&<ModalFrame label="お布施の結果" border="border-violet-400/70" onClose={()=>setDone(null)}>
      <h3 className="text-center text-base font-black text-violet-200">お布施をしました</h3>
      <div className="mt-3 space-y-1.5">
        {row('絆Lv', `Lv.${done.fromLevel} → Lv.${done.toLevel}`, 'text-pink-300')}
        {row('絆経験値', `+${fmt(done.xpGained)}`, 'text-emerald-300')}
        {done.gainedPoints>0&&row('強化ポイント', `+${fmt(done.gainedPoints)}`, 'text-amber-300')}
        {done.breakthroughs>0&&row('限界突破', `${done.breakthroughs}回（上限Lv.${done.toCap}）`, 'text-violet-200')}
        {done.reincarnations>0&&row('転生', `${done.reincarnations}回`, 'text-violet-200')}
        {row('使ったダイヤ', fmt(done.spent), 'text-amber-300')}
      </div>
      <div className="mt-4"><ModalCloseButton onClick={()=>setDone(null)} label="閉じる"/></div>
    </ModalFrame>}
  </div>;
}

// お布施の演出。ダイヤの光が集まってマスモンへ吸い込まれ、Lvが数え上がる(限界突破・転生があればその表示も重なる)。
// 画面のどこを押しても飛ばせる。動きを減らす設定のときは短く出して終える。
function MasuOfferingAnimation({ fx, onFinish }) {
  if (homeRefreshOn()) return <RefreshOfferingRite fx={fx} onFinish={onFinish}/>;
  const { plan, baseId, name, colors, src } = fx;
  const reduced = prefersReducedMotion();
  const total = reduced ? 900 : 4200;
  const [shown, setShown] = useState(plan.fromLevel);
  useEffect(()=>{
    const start = Date.now(), rampMs = reduced ? 300 : 2600;
    const tick = setInterval(()=>{
      const t = Math.min(1, (Date.now()-start)/rampMs), eased = 1-Math.pow(1-t,3);
      setShown(Math.round(plan.fromLevel + (plan.toLevel-plan.fromLevel)*eased));
      if (t>=1) clearInterval(tick);
    }, 40);
    const end = setTimeout(onFinish, total);
    return ()=>{ clearInterval(tick); clearTimeout(end); };
  }, []);
  const up = plan.toLevel - plan.fromLevel;
  return <div className="mh-offering-animation" role="status" aria-live="polite" aria-label="お布施の演出" onClick={onFinish}>
    <div className="mh-offering-beams" aria-hidden="true">{Array.from({length:7},(_,i)=><i key={i} style={{'--i':i}}></i>)}</div>
    <div className="mh-offering-ring" aria-hidden="true"></div>
    <div className="mh-offering-gems" aria-hidden="true">{Array.from({length:14},(_,i)=><i key={i} style={{'--i':i}}><Gem size={16}/></i>)}</div>
    <div className="mh-offering-mon"><DyedMonsterImage baseId={baseId} src={src} alt={name} masuColors={colors} className="w-full h-full object-contain"/></div>
    {plan.reincarnations>0&&<div className="mh-offering-flash" aria-hidden="true"></div>}
    <div className="mh-offering-copy">
      <div className="mh-offering-title">{plan.reincarnations>0?'お布施 ＆ 転生':plan.breakthroughs>0?'お布施 ＆ 限界突破':'お布施'}</div>
      <div className="mh-offering-level">Lv.<b>{shown}</b></div>
      <div className="mh-offering-xp">絆経験値 +{plan.xpGained.toLocaleString()}</div>
      {up>0&&<div className="mh-offering-up">LEVEL UP! +{up}</div>}
      {plan.breakthroughs>0&&<div className="mh-offering-badge">限界突破 ×{plan.breakthroughs}　上限 Lv.{plan.fromCap} → {plan.toCap}</div>}
      {plan.reincarnations>0&&<div className="mh-offering-badge is-reincarnate">転生 ×{plan.reincarnations}</div>}
      {plan.gainedPoints>0&&<div className="mh-offering-points">強化ポイント +{plan.gainedPoints.toLocaleString()}</div>}
    </div>
    <div className="mh-offering-skip">タップでスキップ</div>
  </div>;
}
