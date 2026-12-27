// ==== 画面: アイテム(gameState === 'ITEM_INVENTORY') ====
//
// MonsterHeroGame から切り出した4画面目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-5)。
// 型は 51〜53 と同じ。
//
// 【この画面ならではの注意】
// ・戻り先はホームではなくプロフィール。画面は行き先を知らなくてよいので props(onBack)で受ける
// ・「使う」を押したときの対象えらび(pendingItemUse)は MonsterHeroGame 側の別画面なので、
//   ここは「どのアイテムを使うか」を渡すだけ
// ・一覧に出す品(BREEDER_MARKET_ITEMS / HERO_PROOF_ITEM / speciesTranscendFruitItems)と
//   難易度の表示(DIFFICULTY_SETTINGS)は共有層の持ち物なので props にしない
// ・この画面にタイマーは無い(docs/refactor/SCREEN_EFFECTS_MAP.md に ITEM_INVENTORY の行が無い)
// 説明文が同じ行は、文節の分割と折り返し用の要素を再利用する。
const InventoryItemDescription = ({ text }) => React.useMemo(() => helpWrap(text), [text]);
function ItemInventoryScreen({ ownedItems, onBack, backLabel = '戻る', onUseItem }) {
  // 超越の実(虹・種族別)はマーケットで売る商品ではなく種族チャレンジの初回クリア報酬でしか
  // 増えないため、種族別ぶんはBREEDER_MARKET_ITEMSに登録していない(虹だけは購入もできるので
  // 登録済み)。ここでだけ両方を合わせて、持っているものを一覧に出す
  const inventoryItems = [
    ...BREEDER_MARKET_ITEMS.filter(item=>item.type==='item'&&(ownedItems[item.id]||0)>0),
    ...((ownedItems[HERO_PROOF_ITEM_ID]||0)>0?[HERO_PROOF_ITEM]:[]),
    // 勇者の証片も売り物ではないので BREEDER_MARKET_ITEMS に無い。ここで並べる
    // (2026-09-13・ユーザー指示「勇者の証片はアイテム欄に並ぶようにしてね」)
    ...((ownedItems[HERO_PROOF_SHARD_ITEM_ID]||0)>0?[HERO_PROOF_SHARD_ITEM]:[]),
    // 魂格の結晶もマーケットでは売らない(ジャックの報酬)。使うのはマスモン詳細の魂格特性
    ...((ownedItems[SOUL_CRYSTAL_ITEM_ID]||0)>0?[SOUL_CRYSTAL_ITEM]:[]),
    ...Object.values(speciesTranscendFruitItems()).filter(item=>(ownedItems[item.id]||0)>0),
  ];
  if (homeRefreshOn()) return <RefreshItemInventoryScreen items={inventoryItems} {...{ ownedItems, onBack, backLabel, onUseItem }}/>; // 全画面の一新(印が入の時だけ)
  // 「使う場所」の案内は8分岐あり、右列の幅が文字数ぶんバラバラだった。
  // 幅をそろえると、真ん中(名前・説明)の折り返しも行ごとに動かなくなる。
  // 「使う」ボタン(w-[84px])と同じ幅にして、右端を1本の線にそろえる。
  const usageNoteClass = 'shrink-0 w-[84px] text-center text-[10px] font-black leading-tight text-slate-400';
  return (
      <div data-mh-screen className={SCREEN_SHELL_CLASS}>
        <ScreenHead title="アイテム" icon={<Package size={20}/>} accent="text-teal-300" onBack={onBack}/>
        <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="inventory" compact/></div>
        <ScreenLead>所持しているアイテムです。使う場所が決まっているアイテムは右側に表示します。</ScreenLead>
        <div className={SCREEN_LIST_CLASS}>
          {inventoryItems.length===0?(
            <ScreenEmpty emoji="🎒" lines={['まだアイテムを持っていません。','マーケットの「アイテム」タブから購入できます。']}/>
          ):(
            <div className="flex flex-col gap-2 pb-4">
              {inventoryItems.map(item=>(
                <div key={item.id} className="rounded-2xl border border-teal-500/30 bg-slate-900 p-3 flex items-center gap-3 min-h-[76px]">
                  <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white/10 shrink-0 flex items-center justify-center bg-black/30">{item.icon?<img src={item.icon} alt={item.name} className="w-full h-full object-cover"/>:<span className="text-2xl">{item.emoji}</span>}</div>
                  <div className="flex-1 min-w-0">
                    {/* 名前は切らずに折り返す。右に所持数と使う場所が並ぶので、1行に収めると「虹のプシ…」のように名前が読めなかった */}
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0 text-[13px] leading-snug font-black text-white">{item.name}</div>
                      <span className="shrink-0 rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[11px] font-black tabular-nums text-teal-300">所持数: {ownedItems[item.id]}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-relaxed mt-1"><InventoryItemDescription text={typeof assistantLifeItemDesc==='function'?assistantLifeItemDesc(item):item.desc}/></div>
                  </div>
                  {/* スキップチケットや超越の実はマスモン詳細の別の場所で使うものなので、使う場所だけ案内する */}
                  {item.usage==='battleSkip'
                    ? <div className={usageNoteClass}>バトルの<br/>{DIFFICULTY_SETTINGS[item.skipDifficulty]?.label}<br/>スキップで使用</div>
                    : item.usage==='breakthrough'
                    ? <div className={usageNoteClass}>神殿の<br/>限界突破で<br/>使用</div>
                    : item.usage==='uniqueSkillReset'
                    ? <div className={usageNoteClass}>マスモン詳細の<br/>固有技強化で<br/>使用</div>
                    : item.usage==='transcendReset'
                    ? <div className={usageNoteClass}>マスモン詳細の<br/>超越強化で<br/>使用</div>
                    : item.usage==='transcendFruit'
                    ? <div className={usageNoteClass}>マスモン詳細の<br/>超越強化で<br/>使用</div>
                    : item.usage==='soulRank'
                    ? <div className={usageNoteClass}>神殿の<br/>魂格進化で<br/>使用</div>
                    : item.usage==='heroProofShard'
                    ? <div className={usageNoteClass}>マーケットで<br/>{HERO_PROOF_SHARD_PER_PROOF}個→<br/>勇者の証1個</div>
                    : item.id==='buddy_trait_seed'
                    ? <div className={usageNoteClass}>M/B管理の<br/>マスモン一覧で<br/>使用</div>
                    : item.usage==='rhythmBuddy'
                    ? <div className={usageNoteClass}>モンヒロビートの<br/>マルチで<br/>マスモンを呼ぶ</div>
                    : item.usage==='assistantPeer'&&typeof assistantLifeEnabled==='function'&&assistantLifeEnabled()
                    ? <button type="button" data-assistant-life-item-use={item.id} onClick={()=>assistantLifeOpenScreen()} className="shrink-0 w-[84px] min-h-[44px] rounded-xl border border-amber-300/60 bg-amber-400/15 text-[12px] font-black text-amber-100 active:scale-95">使う ▸</button>
                    : item.usage==='assistantLife'&&typeof assistantLifeEnabled==='function'&&assistantLifeEnabled()
                    ? <button type="button" data-assistant-life-item-use={item.id} onClick={()=>assistantLifeOpenScreen()} className="shrink-0 w-[84px] min-h-[44px] rounded-xl border border-amber-300/60 bg-amber-400/15 text-[12px] font-black text-amber-100 active:scale-95">使う ▸</button>
                    : item.usage==='assistantLife'
                    ? <div className={usageNoteClass}>助手ライフで<br/>使う</div>
                    : item.usage==='assistantPeer'
                    ? <div className={usageNoteClass}>プロフィールの<br/>助手どうしの<br/>関係図で使う</div>
                    : item.usage==='soulRankRespec'||item.usage==='soulCrystal'
                    ? <div className={usageNoteClass}>マスモン詳細の<br/>魂格特性で<br/>使用</div>
                    : <button onClick={()=>onUseItem(item.id)} className="shrink-0 w-[84px] min-h-[44px] rounded-xl bg-teal-600 text-[12px] font-black text-white active:scale-95">使う</button>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>  );
}
// 新しい見た目(全画面の一新 B組・2026-12-22)。使う場所ごとの棚に、品物の絵を大きく並べる。決まりは 42-refresh-b.jsx の .rfb-shelf / .rfb-good
//   usage → [棚, 棚の中の案内]。ここに無い usage は、今までどおり「使う」ボタン(「ここで使う」の棚)
const RFB_ITEM_PLACES = Object.freeze({ use: ['ここで使う', 'gift'], battle: ['バトルのスキップで使う', 'attack'], temple: ['神殿で使う', 'shine'], masu: ['マスモン詳細で使う', 'paw'], market: ['マーケットで使う', 'gem'], beat: ['モンヒロビートで使う', 'note'], life: ['助手に使う', 'bond'] });
const rfbItemPlace = (item) => {
  const life = typeof assistantLifeEnabled === 'function' && assistantLifeEnabled();
  if (item.id === 'buddy_trait_seed') return ['masu', 'マスモン一覧'];
  switch (item.usage) {
    case 'battleSkip': return ['battle', DIFFICULTY_SETTINGS[item.skipDifficulty]?.label || ''];
    case 'breakthrough': return ['temple', '限界突破'];
    case 'soulRank': return ['temple', '魂格進化'];
    case 'uniqueSkillReset': return ['masu', '固有技強化'];
    case 'transcendReset': case 'transcendFruit': return ['masu', '超越強化'];
    case 'soulRankRespec': case 'soulCrystal': return ['masu', '魂格特性'];
    case 'heroProofShard': return ['market', `${HERO_PROOF_SHARD_PER_PROOF}個 → 勇者の証1個`];
    case 'rhythmBuddy': return ['beat', 'マルチでマスモンを呼ぶ'];
    case 'assistantLife': return ['life', life ? null : '助手ライフ']; // 家具と特別な治療。前は抜けていて、助手ライフを開かない「使う」が出ていた
    case 'assistantPeer': return ['life', life ? null : 'プロフィールの関係図'];
    default: return ['use', null];
  }
};
// 棚は「どこで使うか」。数の多い2つ(種族ごとの超越の実・家具)だけは、自分の棚に分ける
const RFB_ITEM_SHELVES = Object.freeze({ ...RFB_ITEM_PLACES, fruit: ['超越の実', 'grow'], life: ['助手に贈る・使う', 'bond'], room: ['助手の部屋に置く家具', 'home'] });
const RFB_ITEM_SHELF_ORDER = Object.freeze(['use', 'battle', 'masu', 'temple', 'market', 'beat', 'fruit', 'life', 'room']);
const rfbItemShelf = (item) => (item.usage === 'transcendFruit' ? 'fruit' : /^furn_/.test(item.id) ? 'room' : rfbItemPlace(item)[0]);
// タブは「何の品か」。トレーニングチケットは、育てる品でも券でもあるので両方に出す(どちらから探しても見つかる)
const RFB_ITEM_TABS = Object.freeze([
  { id: 'all', label: 'すべて', has: () => true },
  { id: 'grow', label: '育成', has: (item) => ['use', 'temple', 'masu', 'fruit', 'market'].includes(rfbItemShelf(item)) },
  { id: 'ticket', label: '券', has: (item) => /ticket/.test(item.id) && item.id !== 'unique_skill_reset_ticket' },
  { id: 'life', label: '助手', has: (item) => rfbItemShelf(item) === 'life' },
  { id: 'room', label: '家具', has: (item) => rfbItemShelf(item) === 'room' },
]);
// 選んだ大きさとタブは、次に開いた時も同じ(端末だけ・新しい鍵)。読めない値は「小さい・すべて」
const ITEM_VIEW_KEY = 'mh_item_view_v1';
const normalizeItemView = (v) => ({ size: v && v.size === 'l' ? 'l' : 's', tab: v && RFB_ITEM_TABS.some((t) => t.id === v.tab) ? v.tab : 'all' });
const readItemView = () => { try { return JSON.parse(localStorage.getItem(ITEM_VIEW_KEY)); } catch (_) { return null; } };
const writeItemView = (v) => { try { localStorage.setItem(ITEM_VIEW_KEY, JSON.stringify(v)); } catch (_) { /* 覚えられなくても使える */ } };
const rfbItemCount = (n) => Number(n).toLocaleString();
// 小さい升の名前。「超越の実（モッチー種）」は、かっこの所で2行に分ける
const rfbItemTileName = (name) => { const m = /^(.+?)（(.+)）$/.exec(name); return m ? <>{m[1]}<br/>{m[2]}</> : rfRewardNameNodes(name); };
const rfbItemDesc = (item) => (typeof assistantLifeItemDesc === 'function' ? assistantLifeItemDesc(item) : item.desc);
// 使う場所の案内か、使うボタン。大きい札・小さい升の窓・見本Bの台で同じ物を出す
const RfbItemUse = ({ item, onUseItem, onDone = null, thin = true }) => {
  const [place, where] = rfbItemPlace(item);
  if (where != null) return <span className="where" style={JA_LABEL_STYLE}>{jaWrap(where)}</span>;
  return place === 'life' ? <PlateButton thin={thin} data-assistant-life-item-use={item.id} onClick={() => { if (onDone) onDone(); assistantLifeOpenScreen(); }}>使う ▶</PlateButton>
    : <PlateButton thin={thin} data-item-use={item.id} onClick={() => { if (onDone) onDone(); onUseItem(item.id); }}>使う</PlateButton>;
};
const RfbItemWindow = ({ item, count, onUseItem, onClose }) => {
  const [place, where] = rfbItemPlace(item);
  return <ModalSheet label={item.name} title={rfRewardNameNodes(item.name)} dataProps={{ 'data-item-window': item.id }} onClose={onClose}
    footer={where != null ? null : <PlateRow><PlateButton thin data-mh-back="" onClick={onClose}>閉じる</PlateButton><RfbItemUse {...{ item, onUseItem }} onDone={onClose} thin={false}/></PlateRow>}>
    <div className="rfb-bag-win">
      <span className="stand"><span className="art"><RfItemArt itemId={item.id} size={104}/></span><span className="own">×{rfbItemCount(count)}</span></span>
      <p><InventoryItemDescription text={rfbItemDesc(item)}/></p>
      {where != null && <p className="where"><small>使う所</small><span style={JA_LABEL_STYLE}>{jaWrap(`${RFB_ITEM_PLACES[place][0].replace(/(の.+)?で使う$|に使う$/, '')}${where ? `・${where}` : ''}`)}</span></p>}
    </div>
  </ModalSheet>;
};
function RefreshItemInventoryScreen({ items, ownedItems, onBack, backLabel, onUseItem }) {
  const stored = useMemo(readItemView, []), planB = !!(stored && stored.plan === 'b'); // planB は見本の間だけ(社長が選んだら片方を消す)
  const [view, setView] = useState(() => normalizeItemView(stored)), [openId, setOpenId] = useState(null), listRef = useRef(null);
  const change = (patch) => { const next = { ...view, ...patch }; setView(next); writeItemView(planB ? { ...next, plan: 'b' } : next); if (listRef.current) listRef.current.scrollTop = 0; };
  const tab = RFB_ITEM_TABS.find((t) => t.id === view.tab), shown = items.filter(tab.has);
  const shelves = RFB_ITEM_SHELF_ORDER.map((id) => ({ id, rows: shown.filter((item) => rfbItemShelf(item) === id) })).filter((s) => s.rows.length);
  const open = items.find((item) => item.id === openId) || null, picked = planB ? (shown.includes(open) ? open : shown[0]) : null;
  const big = (item) => <article key={item.id} className="rfb-good" data-item={item.id}>
    <span className="own" aria-label={`所持数 ${ownedItems[item.id]}`}>×{rfbItemCount(ownedItems[item.id])}</span>
    <span className="art"><RfItemArt itemId={item.id} size={66}/></span>
    <b style={JA_LABEL_STYLE}>{jaWrap(item.name)}</b>
    <p><InventoryItemDescription text={rfbItemDesc(item)}/></p>
    <RfbItemUse {...{ item, onUseItem }}/>
  </article>;
  const small = (item) => <button key={item.id} type="button" className={`rfb-tile${picked === item ? ' on' : ''}`} data-item={item.id} aria-label={`${item.name} 所持数 ${ownedItems[item.id]}`} aria-pressed={planB ? picked === item : undefined} onClick={() => setOpenId(item.id)}>
    <span className="art"><RfItemArt itemId={item.id} size={planB ? 46 : 54}/></span>
    <span className={`own${ownedItems[item.id] >= 100000 ? ' long' : ''}`}>×{rfbItemCount(ownedItems[item.id])}</span>
    {!planB && <b style={JA_LABEL_STYLE}>{rfbItemTileName(item.name)}</b>}
  </button>;
  const isBig = !planB && view.size === 'l';
  return (
    <div data-mh-screen data-rfb="items" data-item-size={planB ? 'b' : view.size} className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="アイテム" onBack={onBack} backLabel={backLabel}
        right={!planB && items.length > 0 ? <SegSwitch aria-label="品物の大きさ" data-item-size-switch="" value={view.size} onChange={(size) => change({ size })} items={[{ id: 's', label: '小さい' }, { id: 'l', label: '大きい' }]}/> : null}/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="inventory" compact/></div>
      {items.length > 0 && <ScreenTabs className="rfb-bag-tabs" items={RFB_ITEM_TABS} value={view.tab} onChange={(id) => { setOpenId(null); change({ tab: id }); }}/>}
      {picked && <div className="rfb-tray" data-item-tray={picked.id}>
        <span className="art"><RfItemArt itemId={picked.id} size={70}/></span>
        <div><b style={JA_LABEL_STYLE}>{rfRewardNameNodes(picked.name)}</b><span className="own">×{rfbItemCount(ownedItems[picked.id])}</span></div>
        <p key={picked.id}><InventoryItemDescription text={rfbItemDesc(picked)}/></p>
        <RfbItemUse item={picked} onUseItem={onUseItem}/>
      </div>}
      <div ref={listRef} className={`${SCREEN_LIST_CLASS} pb-4${isBig || !shelves.length ? '' : ' rfb-bag'}`}>
        {!items.length ? <ScreenEmpty emoji={<GameMark id="gift" size={44}/>} lines={['まだアイテムを持っていません。', 'マーケットの「アイテム」タブから購入できます。']}/>
          : !shelves.length ? <ScreenEmpty emoji={<GameMark id="gift" size={44}/>} lines={[`「${tab.label}」の品は、まだ持っていません。`]}/>
            : shelves.map((s) => <section key={s.id} className={`rfb-shelf${!isBig && s.rows.length <= 2 ? ' half' : ''}`} data-item-shelf={s.id}>
              <h3><GameMark id={RFB_ITEM_SHELVES[s.id][1]} size={20}/>{RFB_ITEM_SHELVES[s.id][0]}</h3>
              <div className={isBig ? 'goods' : 'tiles'}>{s.rows.map(isBig ? big : small)}</div>
            </section>)}
      </div>
      {!planB && open && <RfbItemWindow item={open} count={ownedItems[open.id]} onUseItem={onUseItem} onClose={() => setOpenId(null)}/>}
    </div>
  );
}
