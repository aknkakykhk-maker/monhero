
// ── ビートクエスト: 落ちる物の確率・手に入れた武器・武器を育てる画面(社長 12/24・r1223-367「この形で作る」) ──
// 計算は 39-beat-quest-farm.jsx、保存は 80-screen-rhythm-quest.jsx の beatQuestArmPlus / beatQuestArmFuse / beatQuestArmMelt
const BQF_CSS = `
.bqf-got{margin:8px 0}.bqf-got .h{margin:0 0 6px;font-size:13px;font-weight:900}
.bqf-got ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px}.bqf-got .bqf-it{grid-template-columns:32px auto;column-gap:4px;align-items:center;justify-items:start;padding:3px 8px 3px 4px}.bqf-got .bqf-it img,.bqf-got .bqf-it svg{width:32px;height:32px;grid-row:1/3}
.bqf-it{display:grid;justify-items:center;gap:2px;min-width:0;padding:4px 2px;background:#201a13;border:0;border-bottom:2px solid var(--fr,#cfc7b6);color:#ffefd7;font-size:11px;font-weight:700;line-height:15px;text-align:center}
.bqf-it img,.bqf-it svg{width:44px;height:44px;object-fit:contain}.bqf-it b{font-weight:900;color:var(--fr)}
.bqf-N{--fr:#cfc7b6}.bqf-U{--fr:#6db3ff}.bqf-R{--fr:#c9a4ff}.bqf-L{--fr:#f6c644}
.bqf-odds{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums;margin-bottom:12px}
.bqf-odds :is(th,td){padding:7px 4px;border-bottom:1px solid #826441;text-align:right}.bqf-odds th:first-child{text-align:left}.bqf-odds thead th{font-size:11px;color:#ebd6b8}
.bqf-forms{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;margin-bottom:12px}
.bqf{display:flex;flex-direction:column}
.bqf .bqf-stage{position:relative;flex:1 1 0;min-height:112px;display:flex;align-items:center;justify-content:center;gap:16px;padding:8px 12px;background:linear-gradient(#17120cb8,#17120cb8),url(images/story-bg/bq_town_shop.jpg) center/cover;overflow:hidden}
.bqf .bqf-stage>img{height:min(88%,260px);max-width:48%;object-fit:contain}.bqf .bqf-stage>img.pop{animation:bqfPop .35s ease-out}
.bqf .bqf-stage p{margin:0;font-size:13px;line-height:1.5}.bqf .bqf-stage h3{margin:0;font-size:20px;font-weight:900;color:var(--fr)}.bqf .bqf-stage .st{color:#fde047;font-size:16px;min-height:24px}.bqf .bqf-stage .at{font-size:24px;font-weight:900;line-height:1.2}
.bqf .bqf-res{position:absolute;right:12px;top:10px;padding:4px 14px;border:3px solid #b3261e;color:#b3261e;background:#fff4dcf2;font-size:20px;font-weight:900;transform:rotate(-8deg)}.bqf .bqf-res.fail{border-color:#51483a;color:#51483a}
/* 幅320の「育てる」: 右上だと武器の名前と技の名前が隠れるので、攻撃の数字の右の空きへ */
@media(max-width:340px){.mhqg.bqf>.bqf-stage>.bqf-res{top:auto;bottom:12px;right:8px;padding:3px 8px;font-size:14px;border-width:2px}}
.bqf .bqf-foot{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:4px 12px calc(12px + var(--mh-sa-bottom,0px))}
.bqf .bqf-foot:has([data-bq-worn]){grid-template-columns:1fr minmax(max-content,1fr)}
.bqf .bqf-foot:has([data-bq-worn]) .mhg-plate{padding-inline:4px}
@keyframes bqfPop{40%{transform:scale(1.14)}}
@media(prefers-reduced-motion:reduce){.bqf .bqf-stage>img.pop{animation:none}}`;
const BQF_WIDE_CSS = `
.bqf{display:grid;grid-template-columns:42% minmax(0,1fr);grid-template-rows:auto 1fr auto auto}.bqf>.mhqg-hd{grid-column:1/-1}.bqf .bqf-stage{grid-column:1;grid-row:2/5;min-height:0}
.bqf .bqf-rows{grid-column:2;overflow-y:auto;padding-top:6px}
/* 低い横(高さ320。縦横ボタンで回した時も同じ)は詰める */
@media(max-width:340px),(max-height:340px){.mhqg.bqf>.mhqg-hd{padding-top:0}.bqf .bqf-stage{gap:8px;padding:4px 6px}.bqf .bqf-stage>img{max-width:40%}.bqf .bqf-stage h3{font-size:15px;word-break:auto-phrase}.bqf .bqf-stage p{font-size:11px;word-break:auto-phrase}.bqf .bqf-stage .at{font-size:20px}
 .bqf .bqf-rows{padding-top:0}.mhqg.bqf .bqq-tb{padding:0 10px 2px}.bqf .bqf-foot{padding:2px 10px 5px}.bqf .bqf-foot .mhg-plate{min-height:44px;padding-block:2px}}`;
const bqfPct = (v) => { const n = v * 100; return `${n >= 10 || Math.abs(n - Math.round(n)) < 0.05 ? Math.round(n) : n.toFixed(1)}%`; };

// 持ち物へ入らなかった物の行き先
const beatQuestLootFate = (w) => (w.melt ? `→かけら${w.melt}` : w.later ? '(あとで入る)' : '');
// 結果の画面: 落ちた新しい武器とかけら。戦いごとに受け取り済み
const BeatQuestFarmGot = ({ run }) => {
  const got = (run && run.farmGot) || [], shard = (run && run.farmShard) || 0, bad = !!(run && run.farmBad), trip = Number(run && run.trip) || 0, mats = Object.entries((run && run.farmMats) || {}).filter(([id]) => BEAT_QUEST_MATS[id]); if (!got.length && !shard && !bad && !mats.length && !trip) return null;
  return (<div className="bqf-got" data-beat-quest-farm-got><ViewCss>{BQF_CSS}</ViewCss><p className="h">入手した物</p>{bad ? <p role="alert">周回の記録を読み込めず、かけらを受け取れませんでした</p> : null}
    <ul>{trip ? <li className="bqf-it" data-beat-quest-trip={trip}><img src={BEAT_QUEST_TRIP_ART} alt="" draggable={false} /><b>遠征</b><span>{trip}周ぶん</span></li> : null}{got.map((w) => <li key={w.uid} className={`bqf-it bqf-${w.rarity}`}><img src={beatQuestLootArt(w)} alt="" draggable={false} /><b style={JA_WRAP_STYLE}>{beatQuestFoeNameWrap(beatQuestLootName(w))}</b><span>{beatQuestLootKind(w)}・{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}{beatQuestLootFate(w)}</span>{w.form ? <BeatQuestArmTechLine w={w} /> : null}</li>)}
      {shard ? <li className="bqf-it">{BQG_SHARD}<b>かけら</b><span>+{shard}</span></li> : null}{mats.map(([id, n]) => <li key={id} className="bqf-it"><img src={BEAT_QUEST_MAT_ART[id]} alt="" draggable={false} /><b style={JA_WRAP_STYLE}>{beatQuestFoeNameWrap(BEAT_QUEST_MATS[id])}</b><span>+{n}</span></li>)}</ul></div>);
};
// 落ちる物の確率。押すと、出る武器の種類・落ちる割合・レア度の割合が出る。抽選と同じ表から作る
// lap … クエストバトル(周回)の割合を出す
const BeatQuestFarmOdds = ({ spot = '', no = 1, lap = false, matTarget = '' }) => {
  const [open, setOpen] = React.useState(false), forms = beatQuestFarmForms(spot, no, beatQuestFarmAxeOk(BEAT_QUEST_STORE.get())), kinds = spot ? [['train', '修行']] : [['minion', '手下'], ['boss', 'ボス']];
  const cols = kinds.map(([id, name]) => [name, lap ? { ...BEAT_QUEST_LAP_DROP[id], n: 1 } : beatQuestFarmRow(id), beatQuestFarmRarity(id, no)]), matOf = beatQuestMatsOf(spot, no, matTarget);
  const port = !spot && beatQuestPortEpisode(no), legend = port && lap && BEAT_QUEST_PORT_LEGENDS[no];
  const extra = !matOf ? [] : spot ? [[BEAT_QUEST_MATS[matOf[0]], [`${BEAT_QUEST_TRAIN_MATS.mat}つ`]], [BEAT_QUEST_MATS[matOf[1]], [`${BEAT_QUEST_TRAIN_MATS.loot}つ`]]] : port && !lap
    ? [[BEAT_QUEST_MATS[matOf[0]], ['—', '初勝利 2つ']], [BEAT_QUEST_MATS[matOf[1]], ['—', '初勝利 1つ']]]
    : [[BEAT_QUEST_MATS[matOf[0]], [bqfPct(BEAT_QUEST_LAP_DROP.minion.mat), '—']], [BEAT_QUEST_MATS[matOf[1]], ['—', '1つ']], ...(lap ? [['修行チケット', ['—', bqfPct(BEAT_QUEST_LAP_DROP.boss.ticket)]]] : [])];
  return (<><ChipButton data-beat-quest-farm-odds onClick={() => setOpen(true)}>{lap ? '確率' : '落ちる物'}</ChipButton>
    {open ? <ModalSheet title="落ちる物" onClose={() => setOpen(false)} dataProps={{ 'data-beat-quest-farm-odds-sheet': '' }} footer={<ModalSheetButton back onClick={() => setOpen(false)}>閉じる</ModalSheetButton>}>
      <ViewCss>{BQF_CSS}</ViewCss>
      {legend ? <p className="mb-2 text-left text-[13px] font-bold" data-beat-quest-port-odds={no}>
        第{no}話　{legend.name}<br />クエストバトルのボス　<span className="whitespace-nowrap">別枠 {BEAT_QUEST_PORT_COST.rate * 100}%〜{BEAT_QUEST_PORT_COST.rate * 100 * (1 + BEAT_QUEST_LAP.dayMax)}%</span>
      </p> : null}
      <div className="bqf-forms">{forms.map((form) => <div key={form} className="bqf-it"><img src={bqgWeaponArt({ form, rarity: 'N', tier: 1 })} alt="" draggable={false} /><span>{beatQuestArmKindName({ form })}</span></div>)}</div>
      <table className="bqf-odds"><thead><tr><th scope="col">1勝ごとに</th>{cols.map(([name]) => <th key={name} scope="col">{name}</th>)}</tr></thead>
        <tbody><tr><th scope="row">武器</th>{cols.map(([name, d]) => <td key={name}>{d.rate < 1 ? bqfPct(d.rate) : `${d.n}本`}</td>)}</tr>
          {['N', 'U', 'R', 'L'].map((r) => <tr key={r}><th scope="row">　{BEAT_QUEST_RARITY_BY_ID[r].name}</th>{cols.map(([name, , w]) => <td key={name}>{w[r] ? bqfPct(w[r]) : '—'}</td>)}</tr>)}
          <tr><th scope="row">強化のかけら</th>{cols.map(([name, d]) => <td key={name}>{d.shard}</td>)}</tr>{extra.map(([name, row]) => <tr key={name}><th scope="row">{name}</th>{row.map((x, i) => <td key={i}>{x}</td>)}</tr>)}</tbody></table>
    </ModalSheet> : null}</>);
};
// 周回の記録が読めない間の知らせ。大きい字で、何が起きたかと、どうすればよいか。縦は2行・幅が足りる横は1行(社長 12/24・r1223-568)
//   壊れている時は、開き直しても読めないので「開き直して」と書かない。do … 画面ごとの2行目(ないと「ゲームを開き直してください」)
const beatQuestFarmBadLines = (st, next = '') => (st.farmWhy === 'broken' ? ['周回の記録が壊れています', next || 'ほかの記録は守られています'] : ['周回の記録を読み込めません', next || 'ゲームを開き直してください']);
const BQF_BAD_CSS = `.bqf-bad{box-sizing:border-box;grid-column:1/-1;flex:none;display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;column-gap:8px;margin:0;padding:5px 8px;border-left:4px solid #ff6b4a;background:#2c100b;color:#fff3d6;text-align:center;line-height:1.3;font-size:13px;font-weight:800}.bqf-bad b{font-size:16px;font-weight:900}`;
const BeatQuestFarmBad = ({ st, next = '' }) => { const [a, b] = beatQuestFarmBadLines(st, next); return <p className="bqf-bad" role="alert" data-beat-quest-farm-bad={st.farmWhy}><ViewCss>{BQF_BAD_CSS}</ViewCss><b>{a}</b><span>{b}</span></p>; };
// 武器を育てる: 上(横は左)に選んだ武器、その下に持っている武器と、する事の札。tab … 'plus' 強化 / 'dup' 重ねる
const BeatQuestArmGrowScreen = ({ st: stNow, story, first = '', tab = 'plus', wide = false, onBack, onTab = null, onKind = null, backLabel = beatQuestLabBack(story) }) => {
  const lab = beatQuestLabMode(story), show = useBeatQuestLabWork(stNow, !!lab), st = show.st; // 鍛えている間は、押す前の数字のまま
  const order = Object.keys(BEAT_QUEST_ARM_GROW.rarity), held = new Set(Object.values(st.armWield).flat().filter(Boolean));
  const list = st.arms.items.slice().sort((a, b) => held.has(b.uid) - held.has(a.uid) || order.indexOf(b.rarity) - order.indexOf(a.rarity) || b.dup - a.dup || b.plus - a.plus || (a.uid < b.uid ? -1 : 1));
  const [uid, setUid] = React.useState(first), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(false), [sure, setSure] = React.useState(''), [boost, setBoost] = React.useState(''), [ingot, setIngot] = React.useState(false), [from] = React.useState((st.forge && st.forge.n) || 0);
  React.useEffect(() => { setBoost(''); setIngot(false); }, [uid, tab]);
  const w = list.find((x) => x.uid === uid) || list[0]; if (!w) return null;
  const used = beatQuestSlotWornText(st, 'arms', w.uid);
  const top = beatQuestArmPlusMax(w), cost = beatQuestWeaponForgeCost(w.plus), rate0 = beatQuestWeaponForgeRate(w.plus), hm = beatQuestHmBoostOf(st, rate0, boost), rate = beatQuestHmRate(rate0, hm), bar = ingot && beatQuestHmHave(st, beatQuestHmIngot(w.rarity)) > 0, food = bar ? null : beatQuestArmFodder(st.arms, st.armWield, w).find((x) => !beatQuestSlotWornText(st, 'arms', x.uid)) || null;
  const wornFood = !food && !bar && beatQuestSlotMaterialText(st, 'arms', (x) => x !== w && !x.uniq && x.form === w.form);
  const add = food ? (order.indexOf(food.rarity) > order.indexOf(w.rarity) ? 2 : 1) + food.dup : 1, next = { ...w, dup: Math.min(BEAT_QUEST_ARM_GROW.dupMax, w.dup + add) }, up = (a, b) => Math.round((b - a) * 100);
  const job = tab === 'dup' ? 'dup' : 'plus', res = st.forge && st.forge.uid === w.uid && st.forge.n > from && (st.forge.result === 'dup') === (job === 'dup') ? st.forge : null, canPlus = beatQuestFarmOpen(story, 'plus'), canDup = beatQuestFarmOpen(story, 'dup'), starAt = BEAT_QUEST_ARM_GROW.stars.find((n) => n > w.dup);
  const act = async (fn) => { if (busy) return; setBusy(true); setBad(false); const ok = await fn(); setBusy(false); setBad(!ok); setSure(''); };
  const lootId = (BEAT_QUEST_MAT_SETS[beatQuestFormSet(w.form)] || [])[1] || '', loot = !food && lootId && st.farmOk && (st.farm.mats[lootId] || 0) >= BEAT_QUEST_FUSE_LOOT;
  const kind = beatQuestArmKindName(w), free = !used && beatQuestArmFree(w, st.armWield), can = canPlus && w.plus < top;
  return (
    <div data-mh-screen data-beat-quest-gear="arms" className={`mhqg bqf bqf-${w.rarity}`}><BeatQuestGearStyle /><ViewCss>{BQF_CSS + BQQ_CSS + (wide ? BQF_WIDE_CSS : '') + BQG_GROW_CSS + (wide ? BQG_GROW_WIDE_CSS : '')}</ViewCss>
      <div className="mhqg-hd"><ScreenHead title={'育てる'} onBack={onBack} backLabel={backLabel} compact right={beatQuestGearHeadRight(<span className="mhqg-mat" data-beat-quest-gear-shard>{BQG_SHARD}<b className="num">{st.mats.shard.toLocaleString()}</b></span>)} /></div>
      <BeatQuestGrowLeft kind="weapon" onKind={onKind}><div className={`bqf-stage${lab ? ' lab' : ''}`} data-beat-quest-lab={lab || undefined} data-beat-quest-farm-stage={w.uid}>
        <img key={res ? res.n : 0} className={res && res.result !== 'fail' ? 'pop' : ''} src={bqgWeaponArt(w)} alt="" draggable={false} />
        <div className="bql-tx"><h3>{beatQuestArmItemName(w)}{w.plus ? ` +${w.plus}` : ''}</h3><p className="kd">{kind}・{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}</p><BeatQuestArmTechLine w={w} style={BQA_TL_STAGE} /><p className="st">{'★'.repeat(beatQuestArmStar(w))}<span data-beat-quest-arm-stat style={{ marginLeft: 8, color: '#fff3d6', fontSize: 13 }}>{beatQuestArmStatText(w).join(' ')}</span></p><p className="al">技の威力</p><p className="at num">+{up(1, beatQuestArmAtkUp(w))}%</p></div>
        {lab ? <BeatQuestLabCrew target={w.uid} work={show.work} result={res ? res.result : ''} n={res ? res.n : 0} can={can} lack={can && st.farmOk && st.mats.shard < cost} /> : null}
        {res && !show.work ? <i key={`r${res.n}`} className={`bqf-res${res.result === 'fail' ? ' fail' : ''}`} data-beat-quest-farm-result={res.result}>{{ ok: '成功', fail: '失敗', dup: '重ねた' }[res.result]}</i> : null}
      </div></BeatQuestGrowLeft>
      <div className="bqf-rows">{onTab ? <BeatQuestGrowTabs tab={job} story={story} onTab={onTab} /> : null}{!st.farmOk ? <BeatQuestFarmBad st={st} /> : bad ? <p className="mhqg-warn" role="alert">できませんでした。もう一度お試しください。</p> : null}</div>
      <BeatQuestGrowPick name={`${beatQuestArmItemName(w)}${w.plus ? ` +${w.plus}` : ''}`} place="武器" count={list.length} at={w.uid}>{list.map((x) => <button key={x.uid} type="button" className={`bqf-${x.rarity}`} data-beat-quest-farm-arm={x.uid} aria-pressed={x === w} aria-label={`${beatQuestArmItemName(x)}${x.plus ? ` +${x.plus}` : ''}`} onClick={() => { setUid(x.uid); setBad(false); }}><img src={bqgWeaponArt(x)} alt="" draggable={false} loading="lazy" />{x.plus ? <i>+{x.plus}</i> : null}{beatQuestArmStar(x) > 1 ? <i className="st">{'★'.repeat(beatQuestArmStar(x))}</i> : null}</button>)}</BeatQuestGrowPick>
      {job === 'plus' ? <BeatQuestGrowCard id="plus" attr="data-beat-quest-farm-row" name="強化" art={<img src={bqgWeaponArt(w)} alt="" draggable={false} />} from={`+${w.plus}`} to={canPlus && w.plus < top ? `+${w.plus + 1}` : ''} off={!canPlus ? `第${BEAT_QUEST_FARM_OPEN.plus}話で開く` : w.plus >= top ? 'この武器の上限' : ''} rows={[['技の威力', `+${up(1, beatQuestArmAtkUp(w))}%`, `+${up(1, beatQuestArmAtkUp({ ...w, plus: w.plus + 1 }))}%`], [beatQuestArmStatMain(w)[0], `+${beatQuestArmStatMain(w)[1]}`, `+${beatQuestArmStatMain({ ...w, plus: w.plus + 1 })[1]}`]]}
          note={<BeatQuestGrowCost rate={rate} cost={cost} have={st.mats.shard} />} go={<PlateButton data-beat-quest-farm-plus disabled={busy || !st.armOk || !st.farmOk || st.mats.shard < cost} onClick={() => (show.work ? show.skip() : void act(() => show.run(() => (hm ? beatQuestHmArmPlusGo(w.uid, hm) : beatQuestArmPlus(w.uid)), undefined, { k: 'plus', plus: w.plus })))}>強化する</PlateButton>} more={canPlus && w.plus < top ? <BeatQuestHmBoost st={st} rate={rate0} value={hm} onPick={setBoost} /> : null} />
        : <BeatQuestGrowCard id="dup" attr="data-beat-quest-farm-row" name="重ねる" art={<img src={bar ? BEAT_QUEST_ITEM_PAINT[beatQuestHmIngot(w.rarity)] : food || !lootId ? bqgWeaponArt(food || w) : BEAT_QUEST_MAT_ART[lootId]} alt="" draggable={false} />} from={`+${w.dup}`} to={canDup && w.dup < BEAT_QUEST_ARM_GROW.dupMax ? `+${next.dup}` : ''} off={!canDup ? `第${BEAT_QUEST_FARM_OPEN.dup}話で開く` : w.dup >= BEAT_QUEST_ARM_GROW.dupMax ? 'これ以上は重ねられません' : ''} rows={[['技の威力', `+${up(1, beatQuestArmAtkUp(w))}%`, `+${up(1, beatQuestArmAtkUp(next))}%`]]}
          note={bar ? <>{beatQuestHmName(beatQuestHmIngot(w.rarity))}を<b>1つ</b>使う</> : food ? <><span className="k">同じ種類の{kind}を<b>1本</b>使う</span> <span className="k">★{1 + BEAT_QUEST_ARM_GROW.stars.indexOf(starAt) + 1}まで あと{starAt - w.dup}本</span></> : lootId ? <>{wornFood ? <span className="k" style={{ fontSize: 11 }}>{wornFood} </span> : null}{BEAT_QUEST_MATS[lootId]} <b className={loot ? '' : 'ng'}>{BEAT_QUEST_FUSE_LOOT}</b>/{st.farm.mats[lootId] || 0}</> : <span className="ng">{wornFood || `空いている${kind}がない`}</span>} go={<PlateButton data-beat-quest-farm-dup disabled={busy || !st.armOk || (!food && !loot && !bar)} onClick={() => setSure('dup')}>重ねる</PlateButton>} more={canDup && w.dup < BEAT_QUEST_ARM_GROW.dupMax ? <BeatQuestHmIngot st={st} rarity={w.rarity} on={bar} onPick={setIngot} /> : null} />}
      <div className="bqf-foot">{canPlus ? <><PlateButton thin data-beat-quest-farm-lock disabled={busy} onClick={() => void act(() => beatQuestArmLock(w.uid))}>{w.lock ? '鍵を外す' : '鍵をかける'}</PlateButton><PlateButton thin data-beat-quest-farm-melt disabled={busy || !free || !st.farmOk} onClick={() => setSure('melt')}>{used ? <span data-bq-worn style={{ fontSize: 11 }}>{used}</span> : w.lock ? '鍵つき' : free ? `分解 かけら${BEAT_QUEST_ARM_SHARDS[w.rarity]}` : '装備中'}</PlateButton></> : null}</div>
      {sure ? <ModalSheet size="fit" title={sure === 'melt' ? '分解する？' : '重ねる？'} onClose={() => setSure('')} dataProps={{ 'data-beat-quest-farm-sure': sure }} footer={<><ModalSheetButton back disabled={busy} onClick={() => setSure('')}>キャンセル</ModalSheetButton><ModalSheetButton kind={sure === 'melt' ? 'danger' : 'go'} data-beat-quest-farm-sure-go disabled={busy} onClick={() => void act(() => (sure === 'melt' ? beatQuestArmMelt(w.uid) : show.run(() => (bar ? beatQuestHmArmDupGo(w.uid) : food ? beatQuestArmFuse(w.uid, food.uid) : beatQuestLootFuseGo(w.uid)), undefined, { k: 'dup' })))}>{sure === 'melt' ? '分解する' : '重ねる'}</ModalSheetButton></>}>
        <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7 }}>{sure === 'melt' ? `${w.uniq ? `「${beatQuestArmItemName(w)}」` : `${BEAT_QUEST_RARITY_BY_ID[w.rarity].name}の${kind}`}${w.plus ? ` +${w.plus}` : ''}を分解し、かけら${BEAT_QUEST_ARM_SHARDS[w.rarity]}を獲得します。${beatQuestArmInscOf(w).length ? '付いている刻印もなくなります。' : ''}` : food ? `材料の${BEAT_QUEST_RARITY_BY_ID[food.rarity].name}の${kind}${food.plus ? ` +${food.plus}` : ''}はなくなります。${food.plus ? '材料の強化は引きつがれません。' : ''}${beatQuestArmInscOf(food).length ? '材料の刻印もなくなります。' : ''}` : bar ? `${beatQuestHmName(beatQuestHmIngot(w.rarity))}を1つ使います。` : lootId ? `${BEAT_QUEST_MATS[lootId]}を${BEAT_QUEST_FUSE_LOOT}つ使います。` : ''}</p>
      </ModalSheet> : null}
    </div>
  );
};
