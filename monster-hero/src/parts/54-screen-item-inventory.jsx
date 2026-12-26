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
function RefreshItemInventoryScreen({ items, ownedItems, onBack, backLabel, onUseItem }) {
  const shelves = Object.keys(RFB_ITEM_PLACES).map((id) => ({ id, rows: items.filter((item) => rfbItemPlace(item)[0] === id) })).filter((s) => s.rows.length);
  return (
    <div data-mh-screen data-rfb="items" className={SCREEN_SHELL_CLASS}>
      <ScreenHead title="アイテム" onBack={onBack} backLabel={backLabel}/>
      <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="inventory" compact/></div>
      <div className={`${SCREEN_LIST_CLASS} pb-4`}>
        {!shelves.length ? <ScreenEmpty emoji={<GameMark id="gift" size={44}/>} lines={['まだアイテムを持っていません。', 'マーケットの「アイテム」タブから購入できます。']}/>
          : shelves.map((s) => <section key={s.id} className="rfb-shelf" data-item-shelf={s.id}>
            <h3><GameMark id={RFB_ITEM_PLACES[s.id][1]} size={20}/>{RFB_ITEM_PLACES[s.id][0]}</h3>
            <div className="goods">{s.rows.map((item) => {
              const [place, where] = rfbItemPlace(item);
              return <article key={item.id} className="rfb-good" data-item={item.id}>
                <span className="own" aria-label={`所持数 ${ownedItems[item.id]}`}>×{Number(ownedItems[item.id]).toLocaleString()}</span>
                <span className="art"><RfItemArt itemId={item.id} size={66}/></span>
                <b style={JA_LABEL_STYLE}>{jaWrap(item.name)}</b>
                <p><InventoryItemDescription text={typeof assistantLifeItemDesc === 'function' ? assistantLifeItemDesc(item) : item.desc}/></p>
                {where != null ? <span className="where" style={JA_LABEL_STYLE}>{jaWrap(where)}</span>
                  : place === 'life' ? <PlateButton thin data-assistant-life-item-use={item.id} onClick={() => assistantLifeOpenScreen()}>使う ▶</PlateButton>
                    : <PlateButton thin onClick={() => onUseItem(item.id)}>使う</PlateButton>}
              </article>;
            })}</div>
          </section>)}
      </div>
    </div>
  );
}
