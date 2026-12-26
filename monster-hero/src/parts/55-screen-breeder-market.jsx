// ==== 画面: マーケット(gameState === 'BREEDER_MARKET') ====
//
// MonsterHeroGame から切り出した5画面目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-6)。
// 型は 51〜54 と同じ。
//
// 【この画面ならではの注意】
// ・購入(buyMarketItem)と勇者の証での交換(exchangeSoulRankRespecByProof)は
//   保存を伴うので中身は MonsterHeroGame 側に残し、props で受け取る。画面は「どれを」だけ渡す
// ・所持しているか(isMarketItemOwned)は本体の state(解放済みモンスター・教え・アイコン)を
//   見るので、判定ごと props で受け取る
// ・購入処理中かどうかは ref(marketPurchaseProcessingRef)で持っている。ref は変わっても
//   描き直しが起きないので、**ここでも props は真偽値**にしてある(描画のたびに読む今の作りと同じ)。
//   ref そのものを渡すと「画面が本体の中身を持つ」形になるので渡さない
// ・商品の並べ方(MARKET_GRID_CLASS)と1枚のカード(MarketProductCard)は共有層 20 の持ち物
// ・助手の告知(assistantNotice)は更新履歴 → data/assistants.js の仕組みで、この画面とは別。
//   ここが変わっても boot/market-notice-check の対象は動かない
// ・この画面にタイマーは無い(docs/refactor/SCREEN_EFFECTS_MAP.md に BREEDER_MARKET の行が無い)
//
// 【どの売り場も同じ部品で描く】(2026-09-28 ユーザー指示「ショップの作りを全部統一して」)
// ・商品は MarketProductCard を MARKET_GRID_CLASS(3列)で並べる。ビートP交換所も同じ
// ・上の残高は MarketBalanceBar、知らせは MarketNotice
// ・買う/交換するときは、どの品も MarketPurchaseSheet(確認の窓)を通す。
//   以前は円盤石・アシスト・アイコン・勇者の証の交換が、押した瞬間に確認なしで実行されていた
// ・何度も買う品(消耗品・素材)は、どの売り場でも窓で個数を選んでまとめて買える(stackable)。
//   勇者の証(証片で交換)と魂格再編の書(勇者の証で交換)も 2026-10-17 の社長依頼「まとめ買いできるようにして」で加えた。
//   1つしか持てない品(円盤石・アシスト・アイコン・フレーム・着替え)は1つずつ
// ・窓はこの画面が1つだけ持つ(sheet)。保存の中身は本体のまま(onBuy などは成功したら true / {ok:true} を返す)
// MFバトルカードの売り場で、パック・スターターを買って開ける画面へ行き、戻ったときの位置(2026-10-30 社長「パックを買って戻ったら上に戻される」)。
// 開ける画面へ行くとこの画面ごと消える(state も消える)ので、画面の外の変数に覚える。保存はしない(遊んでいる間だけ)。
// 覚え方はフレンドの一覧(#4313)と同じ: 押す前のスクロールの位置と、押した物(行の目印)。戻ったら位置を戻し、押した物が見えなければ真ん中へ寄せる
// 助手の解放(2026-11-11)。これから始める人で、まだ助手でない助手のアシストカードの札に「使うと助手になります」を1行(18-assistant-partner.jsx)
const marketPartnerRibbon = (cardId) => (cardId && typeof assistantPartnerLockedNow === 'function' && assistantPartnerLockedNow(cardId)
  && typeof ASSISTANTS !== 'undefined' && ASSISTANTS.some(a => a && a.id === cardId)) ? '🤝 使うと助手になります' : null;
const CARD_SHOP_ROW_ATTRS = ['data-card-shop-pack','data-card-shop-starter','data-card-shop-disc','data-card-shop-assist'];
const cardShopScrollMemo = { pending:false, tab:null, top:0, row:null };
function BreederMarketScreen({
  gold, breederPoints, ownedItems, marketTab, marketExchangeError, onClearError=null, purchaseProcessing,
  isItemOwned, previewIcon=null, onBack, onSelectTab, onZoomIcon, onBuy, onOpenDetail, onOpenItemDetail, onExchangeSoulRankRespec,
  onExchangeHeroProof, eventPoints=0, onExchangeEventPoints, legendPassActive=false, legendPassLetterAvailable=false, onReadLegendPassLetter=null, onOpenUpcomingDetail, frameConditionOf=null,
  // MFバトルカードの「MFバトルカード」の売り場(区切り2)。いまはMFバトルカードのトップの「マーケットへ」から入ったときだけ渡す(デバッグ専用のあいだ)。
  // { point, starter, shop, busy, onBuyPack(packId,count), onBuyStarter(kit), onExchange(offer) }。initialSection … 最初に開く売り場
  // startSection … 最初に開くだけの売り場(「戻る」はマーケットの入口へ。initialSection は来た画面へ戻る)
  cardShop=null, initialSection=null, startSection=null,
  // initialTab … 最初に開く売り場のタブ(助手ライフの「🛒 交換所で手に入れる」から: 'item' 道具の棚 / 'furniture' 家具の棚)
  initialTab=null,
}) {
  // 2026-09-14・マーケットのタブ乱立を避けるため、最初に用途別の入口を選ぶ。
  // 入口だけこの画面のローカル状態で持ち、購入・交換・商品タブの既存stateは親側をそのまま使う。
  const [marketSection,setMarketSection]=useState(initialSection||startSection);
  // MFバトルカードの売り場の、みゅあのひとこと(開いたときに1本選ぶ。台詞は data/assistants.js の MUA_CARD_SHOP_LINES)
  const [cardShopLine]=useState(()=>typeof MUA_CARD_SHOP_LINES!=='undefined'&&MUA_CARD_SHOP_LINES.length?MUA_CARD_SHOP_LINES[Math.floor(Math.random()*MUA_CARD_SHOP_LINES.length)]:{e:'normal',t:''});
  // 開いている購入/交換の確認窓。{ item, balance, stackable, countUnit, grantAmount, grantUnit, confirm(count) }
  const [sheet,setSheet]=useState(null);
  // 横の低い画面(index.html の左右2列の組み替えと同じ条件)かどうか。ビートP交換所の縦の形を切り替えるのに使う
  const shortLandscapeQuery='(orientation: landscape) and (max-height: 600px)';
  const [shortLandscape,setShortLandscape]=useState(()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia(shortLandscapeQuery).matches);
  React.useEffect(()=>{
    if(typeof window==='undefined'||typeof window.matchMedia!=='function') return undefined;
    const mql=window.matchMedia(shortLandscapeQuery);
    const on=()=>setShortLandscape(mql.matches);
    on();
    if(mql.addEventListener){ mql.addEventListener('change',on); return ()=>mql.removeEventListener('change',on); }
    mql.addListener(on); return ()=>mql.removeListener(on);
  },[]);
  const [sheetQuantity,setSheetQuantity]=useState(1);
  const [sheetPending,setSheetPending]=useState(false);
  // 助手がマーケットにいるときの「今日のおすすめ品1割引き」(20-market-notices-help.jsx の assistantMarketPerkToday)。
  // 保存の読み込みが済んだら描き直す。割引き中の品は cost を9割にした写しに差し替え、画面の値段も買う処理の値段もそれを読む
  const [perkTick,setPerkTick]=useState(0);
  React.useEffect(()=>{ let alive=true; Promise.resolve(assistantMarketPerkLoad()).then(()=>{ if(alive) setPerkTick(n=>n+1); }); return ()=>{ alive=false; }; },[]);
  const perkToday=(()=>{ void perkTick; const p=assistantMarketPerkToday(); return p&&!p.used?p:null; })();
  // 円盤石を買えたときの「円盤石から再生」の演出(DiscRebirthFx)。{ monsterId, discIcon }
  const [rebirth,setRebirth]=useState(null);
  // ダイヤショップ以外の売り場のタブ(2026-10-01 ユーザー指示「ビートPの商品をタブわけして / マーケット全体的に統一させて」)。
  // ダイヤショップのタブは本体の marketTab のまま。ほかはこの画面の中だけで持つ(マーケットを出たら最初のタブへ戻る)
  // 開ける画面から戻ったときは、買ったときのタブで開く(cardShopScrollMemo)
  const [sectionTabs,setSectionTabs]=useState(()=>(initialSection==='card'||startSection==='card')&&cardShopScrollMemo.pending&&cardShopScrollMemo.tab?{card:cardShopScrollMemo.tab}:(initialSection&&initialTab?{[initialSection]:initialTab}:{}));
  const cardListRef = React.useRef(null);
  // 助手ライフの「🛒 交換所で手に入れる」から「アイテム」タブで開いたときは、2人に贈る道具の所まで送る(1回だけ)
  React.useEffect(()=>{
    if(!(initialSection==='event'&&initialTab==='item')) return;
    let n=0; const t=setInterval(()=>{ const el=document.querySelector('[data-event-point-life-gift]'); n++;
      if(el){ clearInterval(t);
        // 縦に送れる入れ物だけを動かす(画面全体を動かさない。viewport-height-check の決まり)
        let box=el.parentElement; while(box&&!(/(auto|scroll)/.test(getComputedStyle(box).overflowY)&&box.scrollHeight>box.clientHeight)) box=box.parentElement;
        if(box){ const r=el.getBoundingClientRect(), b=box.getBoundingClientRect(); box.scrollTop+=r.top-b.top-Math.max(0,(b.height-r.height)/2); } }
      else if(n>40) clearInterval(t); },50);
    return ()=>clearInterval(t);
  },[]);
  const cardPressedRowRef = React.useRef(null); // 一覧で最後に押した行 { attr, value }(確認の窓の「買う」は行の外なので上書きしない)
  const mountedRef = React.useRef(true);
  React.useEffect(()=>()=>{ mountedRef.current=false; },[]);
  // 戻ったとき: 位置を戻す。戦術カードなどは中身が後から出るので、行が出るまで数コマ待つ(scrollIntoView は使わない)
  React.useLayoutEffect(()=>{
    const memo=cardShopScrollMemo;
    if (!((initialSection==='card'||startSection==='card')&&memo.pending)) return;
    memo.pending=false;
    let tries=0, raf=0;
    const apply=()=>{
      const box=cardListRef.current;
      const row=box&&memo.row?box.querySelector(`[${memo.row.attr}="${String(memo.row.value).replace(/"/g,'')}"]`):null;
      const ready=box&&(row||(!memo.row&&box.scrollHeight-box.clientHeight>=memo.top));
      if (box&&(ready||tries>=40)) {
        box.scrollTop=memo.top;
        if (row) { const b=box.getBoundingClientRect(), r=row.getBoundingClientRect();
          if (r.top<b.top||r.bottom>b.bottom) box.scrollTop+=(r.top-b.top)-(b.height-r.height)/2; }
        return;
      }
      tries++; raf=requestAnimationFrame(apply);
    };
    apply();
    return ()=>cancelAnimationFrame(raf);
  },[]);
  // 買う直前に覚える。開ける画面へ行かなかった(失敗・その場で開いた)ときは、すぐ忘れる
  const rememberCardShop=(tab)=>{
    const box=cardListRef.current;
    Object.assign(cardShopScrollMemo,{ pending:true, tab, top:box?box.scrollTop:0, row:cardPressedRowRef.current });
  };
  const withCardShopMemo=(tab,fn)=>fn?async(...args)=>{
    rememberCardShop(tab);
    let r;
    try { r=await fn(...args); } catch (e) { cardShopScrollMemo.pending=false; throw e; }
    if (!(r&&(r===true||r.ok))) cardShopScrollMemo.pending=false;
    else setTimeout(()=>{ if (mountedRef.current) cardShopScrollMemo.pending=false; },1500);
    return r;
  }:fn;
  const safeEventPoints=normalizeRhythmEventPoints(eventPoints);
  const psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const shardHave = ownedItemCount(ownedItems, HERO_PROOF_SHARD_ITEM_ID);
  const proofHave = ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID);
  const marketItems = BREEDER_MARKET_ITEMS.filter(item=>item.shop!==false)
    .map(item=>perkToday&&item.id===perkToday.itemId?{...item,cost:perkToday.discountedCost,perk:true,perkBaseCost:item.cost}:item);
  // 着替え(2026-10-03)。売る服が1着も無いうちは「着替え」タブごと出さない(空のタブを見せない)
  const costumeItems = marketItems.filter(item=>item.type==='costume');
  const diamondTabs = [
    {key:'disc',label:'円盤石'},
    {key:'assist',label:'アシスト'},
    {key:'item',label:'アイテム'},
    ...(costumeItems.length?[{key:'costume',label:'着替え'}]:[]),
  ];
  const activeDiamondTab = diamondTabs.some(tab=>tab.key===marketTab)?marketTab:'disc';
  const diamondItems = marketItems.filter(item=>item.type===activeDiamondTab&&item.type!=='icon'&&item.currency!=='psyche');
  // アイコンは同じキャラを1つにまとめて売る(2026-10-03・ユーザー指示)。中身は「詳細」で見られ、1つ買うと全部手に入る。
  // まとめの定義は data/breeder.js の BREEDER_ICON_GROUPS。代表(いちばん先の中身)の商品を、名前だけ「◯◯のアイコン」にして1枚で出す
  const breederPointItems = (()=>{
    const icons=marketItems.filter(item=>item.type==='icon');
    // 商品の表示順は元のまま。グループの中身だけを、従来の find と同じ先頭一致で引く。
    const iconById=new Map();
    for(const icon of icons) if(!iconById.has(icon.id)) iconById.set(icon.id,icon);
    const seen=new Set(); const out=[];
    icons.forEach(item=>{
      const group=breederIconGroupOf(item.id);
      if(!group){ out.push(item); return; }
      if(seen.has(group.id)) return;
      seen.add(group.id);
      const members=group.memberIds.map(id=>iconById.get(id)).filter(Boolean);
      out.push({ ...members[0], name:`${group.name}のアイコン`, groupMembers:members, groupId:group.id });
    });
    return out;
  })();
  const hasDiscIconCards = breederPointItems.some(item=>/_disc_icon$/.test(item.id));
  // フレーム(2026-10-03)。売る枠が1つも無いうちは「フレーム」タブごと出さない(空のタブを見せない)
  // プレゼントで届く枠(ハロウィン・妖)も、条件だけ並べる。買えない・値段は出さない(2026-10-25 社長「ハロウィン・妖もマーケットに条件だけ出して」)
  const giftFrameItems = (typeof releasedProfileFrames==='function'?releasedProfileFrames():[]).filter(frame=>profileFrameGift(frame))
    // 名前・「詳細」の印・札の折り方は、ほかのフレームの札にそろえる(2026-10-26 ダメダシくんの見回り「のフレームが無い・詳細が無い・届／く」)
    .map(frame=>({ id:frame.id, name:`${frame.name}のフレーム`, emoji:'🖼️', type:'frame', currency:'breederPoint', cost:0, desc:frame.desc||'', giftOnly:true,
      giftHow:PROFILE_FRAME_GIFT_LABELS[profileFrameGift(frame)]||'プレゼントで届きます' }));
  const breederFrameItems = [...marketItems.filter(item=>item.type==='frame'), ...giftFrameItems];
  const itemExchangeItems = marketItems.filter(item=>item.currency==='psyche');
  // どの売り場も「残高 → タブ → 商品」の同じ並びにする。タブの色は売り場の色
  const SECTION_TABS = {
    breeder:{ color:'#d97706', tabs:[{key:'face',label:'アイコン'},...(hasDiscIconCards?[{key:'disc',label:'円盤石アイコン'}]:[]),...(breederFrameItems.length?[{key:'frame',label:'フレーム'}]:[])] },
    exchange:{ color:'#059669', tabs:[{key:'psyche',label:'プシュケー'},{key:'proof',label:'勇者の証'}] },
    card:{ color:'#ea580c', tabs:[{key:'pack',label:'パック'},{key:'tactics',label:'戦術カード'},{key:'starter',label:'スターター'},{key:'disc',label:'円盤石'},{key:'assist',label:'アシスト'}] },
    event:{ color:'#7c3aed', tabs:[{key:'disc',label:'円盤石'},{key:'assist',label:'アシスト'},...(RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS.length?[{key:'frame',label:'フレーム'}]:[]),...(RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS.some(offer=>offer.available!==false)?[{key:'costume',label:'着替え'}]:[]),...(RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS.some(offer=>offer.available!==false)?[{key:'icon',label:'アイコン'}]:[]),{key:'item',label:'アイテム'},...(typeof monsucShopOpen==='function'&&monsucShopOpen()?[{key:'monsuc',label:'モンサク'}]:[]),{key:'stamp',label:'スタンプ'},...(typeof rhythmPaidSongList==='function'&&rhythmPaidSongList().length?[{key:'song',label:'曲'}]:[]),...((typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS.assistantLife===true&&RELEASE_FLAGS.assistantLifeFurniture===true)?[{key:'furniture',label:'家具'}]:[]),{key:'material',label:'強化素材'}] },
  };
  const activeSectionTab = (section) => {
    const tabs=SECTION_TABS[section]?.tabs||[];
    return tabs.some(tab=>tab.key===sectionTabs[section])?sectionTabs[section]:(tabs[0]?.key||null);
  };
  // 「足りません」などの知らせは、起きた売り場と品だけの物。売り場・タブ・品を替えたら消す(2026-12-26。カードの「ビートPが足りません」が、ブリーダーPの品の窓にも出ていた)
  const clearError = () => { if(marketExchangeError&&onClearError) onClearError(); };
  const goSection = (next) => { clearError(); setMarketSection(next); };
  const selectSectionTab = (section,key) => { clearError(); setSectionTabs(prev=>({...prev,[section]:key})); };
  const breederTab = activeSectionTab('breeder');
  const breederTabItems = breederTab==='frame' ? breederFrameItems : breederPointItems.filter(item=>(breederTab==='disc')===/_disc_icon$/.test(item.id));
  const exchangeTab = activeSectionTab('exchange');
  const eventTab = activeSectionTab('event');
  // ビートP交換所のアイテムと強化素材の分け方。育成に使う素材(プシュケー・証片・虹の超越の実・勇者の証)を「強化素材」へ
  const BEAT_POINT_MATERIAL_ITEM_IDS = ['rainbow_psyche','hero_proof_shard','transcend_fruit_rainbow','hero_proof'];
  // レジェンドブリーダー優待パス(2026-11-05)を持っている人は、対象の3つの値段と受け取る数を優待パス還元に差し替えて並べる(交換するときも本体が決め直す)
  // releaseFlag の付いた品物(助手どうしの差し入れなど)は、その公開の印が立つまで並べない
  const eventItemOffers = RHYTHM_EVENT_POINT_SHOP_OFFERS.filter(offer=>!offer.releaseFlag||(typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS[offer.releaseFlag]===true))
    // 助手ライフの家具(furn_*)は「家具」タブだけに並べる(2026-11-08 社長「交換所に家具の段を足すだけ」)
    .filter(offer=>{ const furn=String(offer.itemId||'').startsWith('furn_'); if(eventTab==='furniture') return furn; if(furn) return false; return (eventTab==='material')===BEAT_POINT_MATERIAL_ITEM_IDS.includes(offer.itemId); })
    .map(offer=>rhythmEventPointShopOfferWithPass(offer, legendPassActive===true));
  // 優待パス還元の札がある一覧では、ほかの札にも同じ高さの段を取って、札の高さをそろえる
  const legendPassSlot = eventItemOffers.some(offer=>offer.legendPass===true);
  // 助手ライフの道具・家具の札には、印と上がる物の段を出す(段の高さは同じ一覧の札でそろえる)
  const lifeNoteOf = (offer)=>typeof assistantLifeShopNoteOf==='function'?assistantLifeShopNoteOf(offer.itemId):null;
  const noteSlotOn = legendPassSlot || eventItemOffers.some(offer=>!!lifeNoteOf(offer));
  // scroll … タブが6つ以上のときは1行に並べ、はみ出す分は横へ送る(2段にすると品物が見える高さが減る。2026-10-26 ビートP交換所の7つ)
  //   見た目と押し方は ScreenTabs(41-screen-ui.jsx)と同じ
  //   ★ここに mh-scroll を付けない: 横画面の組み替えは「根の直下の .mh-scroll」を右の一覧(全高)にするので、タブが右いっぱいに伸びて品物へ重なる(2026-10-27)
  const renderSectionTabs = (section, scroll=false) => {
    const items=SECTION_TABS[section].tabs.map(tab=>({id:tab.key,label:tab.label,color:SECTION_TABS[section].color}));
    const value=activeSectionTab(section);
    // カード売り場は5つ(戦術カードが増えた)で等分すると「戦術カー/ド」「スター/ター」と言葉の途中で折れるので、5つから1行にして詰める(2026-10-29)
    // ビートP交換所も5つのときに幅320で「アシ/スト」「アイ/テム」と折れたので、同じく5つから1行に詰める(2026-10-31)
    const tight=section==='card'||section==='event';
    // ビートP交換所に「家具」が加わって8つになり、1行だと右端が「強化素杉」のように切れて見えた(2026-11-08 窓口)。2段に並べて、全部の名前が見えるようにする
    //   6つでも幅375で右端が切れたので、6つは3列・7つ以上は4列の2段にする
    // 新しい見た目(公開の印の内側): 印を付けて小さくし、縦は6列の2段に(総点検22位。見た目は 42-refresh-f.jsx の refreshBeatShopCss)
    const shopRfb=section==='event'&&homeRefreshOn();
    if(section==='event'&&items.length>=6) return <div role="tablist" data-market-tabs-grid={section} data-rbt-shop={shopRfb?'1':undefined} className={`mb-2 grid w-full min-w-0 max-w-full shrink-0 gap-1 ${items.length<=6?'grid-cols-3':'grid-cols-4'}`}>
      {shopRfb&&<style>{refreshBeatShopCss()}</style>}
      {items.map(tab=>{const on=tab.id===value;return <button key={tab.id} type="button" role="tab" aria-selected={on} onClick={()=>selectSectionTab(section,tab.id)}
        className={`mh-tab relative min-h-[40px] min-w-0 rounded-xl px-0 text-[10.5px] font-black leading-tight whitespace-nowrap active:scale-95 ${on?'text-white':'border border-white/10 bg-slate-900 text-slate-400'}`}
        style={on?{background:tab.color}:undefined}>{shopRfb&&<RefreshBeatShopMark id={tab.id}/>}{tab.label}</button>;})}
    </div>;
    if(!scroll||items.length<(tight?5:6)) return <ScreenTabs value={value} onChange={(key)=>selectSectionTab(section,key)} items={items}/>;
    return <div role="tablist" data-market-tabs-scroll={section} className={`mb-2 flex shrink-0 overflow-x-auto pb-0.5 ${tight?'gap-1.5':'gap-2'}`}>
      {items.map(tab=>{const on=tab.id===value;return <button key={tab.id} type="button" role="tab" aria-selected={on} onClick={()=>selectSectionTab(section,tab.id)}
        className={`mh-tab relative min-h-[44px] shrink-0 rounded-xl text-[11px] ${tight?'min-w-[56px] flex-auto whitespace-nowrap px-1.5':'min-w-[68px] px-2.5'} font-black leading-tight active:scale-95 ${on?'text-white':'border border-white/10 bg-slate-900 text-slate-400'}`}
        style={on?{background:tab.color}:undefined}>{tab.label}</button>;})}
    </div>;
  };
  const soulRankRespecItem = marketItems.find(item=>item.id===SOUL_RANK_RESPEC_ITEM_ID) || null;
  const sectionMeta = {
    diamond:{label:'ダイヤショップ',emoji:'💎'},
    breeder:{label:'ブリーダーP交換所',emoji:'🪙'},
    exchange:{label:'アイテム交換所',emoji:'🔄'},
    event:{label:'ビートP交換所',emoji:'🎟️'},
    card:{label:'MFバトルカード',emoji:'🃏'},
  };
  const balanceOf = (currency) => currency==='psyche' ? psycheHave : currency==='heroProofShard' ? shardHave : currency==='heroProof' ? proofHave
    : currency==='beatPoint' ? safeEventPoints : currency==='cardPoint' ? (cardShop ? cardShop.point : 0) : currency==='breederPoint' ? breederPoints : gold;
  const busy = purchaseProcessing || sheetPending;

  const openSheet = (next) => {
    clearError(); setSheetQuantity(1); setSheet(next);
    // 買えた瞬間の音を、確かめている間に先に読む。円盤石は祭壇の演出の音(43-rite-fx.jsx・ギシキくん)
    if(typeof rewardFxOn!=='function'||!rewardFxOn()) return;
    if(!next.rebirth) rewardFxWarm('buy');
    else if(typeof riteWarmSounds === 'function') riteWarmSounds('MASU_REGENERATION');
    else rewardFxWarm('special');
  };
  const closeSheet = () => { if(!sheetPending){ clearError(); setSheet(null); } };
  // 「買う」を素早く2回押しても1回だけ通す。state(sheetPending)は次の描画まで変わらないので、
  // 同じ描画のうちに来た2回目は ref で止める(二重に引かれる・二重にもらえるのを防ぐ。まとめ買いで1回の額が大きくなったため)
  const sheetBusyRef = React.useRef(false);
  const confirmSheet = async (count) => {
    if(!sheet||sheetPending||sheetBusyRef.current) return;
    sheetBusyRef.current = true;
    setSheetPending(true);
    try {
      const result = await sheet.confirm(count);
      if(result===true||result?.ok){
        // 円盤石なら、買えたあとに「円盤石から再生」を出す(円盤石は1体1回なので、その子を初めて手に入れたときだけ)
        if(sheet.rebirth&&ALL_PLAYER_MONSTERS[sheet.rebirth.monsterId]) setRebirth(sheet.rebirth);
        // ほかの品は、買えた物と数を石の札で出す(保存が済んだあとだけ。押せばすぐ消える)
        else if(typeof rewardFxBought==='function') rewardFxBought(sheet,count);
        // 割引き中の品を買えたら、今日の1割引きは使用済み(買えたときだけ。買えなかったら残る)
        if(sheet.item&&sheet.item.perk){ await assistantMarketPerkMarkUsed(); setPerkTick(n=>n+1); }
        setSheet(null);
      }
    } finally { sheetBusyRef.current = false; setSheetPending(false); }
  };
  // 所持数と詳細ボタン。消耗品のカードはどの売り場でもこの形
  const ownedMiddle = (count, detailItem, extraDetail=null) => <>
    <span className={`text-[11px] font-black ${count>0?'text-cyan-300':'text-slate-400'}`}>×{count}</span>
    {detailItem?.desc&&<MarketDetailChip label={`${detailItem.name}の効果を見る`} onClick={()=>onOpenItemDetail(extraDetail?{...detailItem,...extraDetail}:detailItem)}/>}
  </>;

  const renderMarketItem=(item,{showBase=true,showHeroProofExchange=false,row=false}={})=>{
    const comingSoon = item.available === false;
    const owned = !comingSoon && isItemOwned(item);
    // 買える条件つきのフレーム(2026-10-03)。条件を達成するまでは札を出して買えない。詳細で条件と進み具合が読める
    // 札には条件を短く書く(2026-10-20・profileFrameConditionShort。「ジャックを倒すか / イベント終了で」「ザン・エイキ / ビートLv50」)
    const frameCondition = item.type==='frame' && frameConditionOf ? frameConditionOf(item.id,'breederPoint') : null;
    const frameLocked = !!frameCondition && !frameCondition.met && !owned;
    const giftLocked = !!item.giftOnly && !owned;
    const balance = balanceOf(marketCurrencyOf(item));
    const canBuy = !comingSoon && !frameLocked && !owned && !item.giftOnly && balance>=item.cost && !busy;
    // 近日公開予定の子(まだ ALL_PLAYER_MONSTERS にいない)も、案の段階の中身で詳細を開けるようにする
    const detailMon = item.type==='disc' ? (ALL_PLAYER_MONSTERS[item.id] || (comingSoon && typeof UPCOMING_MONSTER_DRAFTS!=='undefined' ? UPCOMING_MONSTER_DRAFTS[item.id] : null) || null) : null;
    const detailTeaching = item.type==='assist' ? TEACHING_CARDS.find(t=>t.id===item.id) : null;
    const isSoulRankRespec=item.id===SOUL_RANK_RESPEC_ITEM_ID;
    const exchangeItem=isSoulRankRespec?{...item,currency:'heroProof',cost:1}:null;
    // 着替えは middle の「詳細」から詳細窓を開ける(2026-11-20 社長。詳細窓に全身絵プレビューが出る。所持済み・近日追加でも同じ)
    // 横長の札(ダイヤショップ・r1119-155 案B)は、中段の「詳細」の代わりに札そのものを押して同じ窓を開く
    const rowCard = !row ? null
      : item.groupMembers||item.type==='icon'||item.giftOnly||(item.type==='item'&&item.desc)||item.type==='costume' ? ()=>onOpenItemDetail(item)
      : item.type==='frame'&&frameCondition ? ()=>onOpenItemDetail({...item,frameCondition})
      : (detailMon||detailTeaching) ? ()=>(detailMon?.draft&&onOpenUpcomingDetail?onOpenUpcomingDetail(item):onOpenDetail(item,detailMon,detailTeaching))
      : null;
    return (
      <React.Fragment key={item.id}>
        {showBase&&<MarketProductCard row={row} onCard={rowCard} rowNote={row&&item.type==='item'?`所持 ${ownedItems[item.id]||0}`:null} previewIcon={previewIcon} ribbon={item.perk?'🛍 助手のおすすめ 1割引き':marketPartnerRibbon(item.type==='assist'?item.id:null)}
          item={item} owned={owned} comingSoon={comingSoon||frameLocked||giftLocked} comingSoonLabel={giftLocked?String(item.giftHow||'プレゼントで届きます').split(/(?<=を)/):item.type==='costume'&&comingSoon?marketCostumeSoonLabel(item):frameLocked?(profileFrameConditionShort(profileFrameById(item.id),'breederPoint')||'条件を達成すると買えます'):undefined} canBuy={canBuy}
          onZoom={()=>onZoomIcon(item)}
          onBuy={()=>openSheet({ item, stackable:item.type==='item'&&!item.perk, confirm:(count)=>onBuy(item,count),
            rebirth:item.type==='disc'?{monsterId:item.id,discIcon:item.icon}:null })}
          detail={detailMon||detailTeaching}
          onDetail={()=>detailMon?.draft&&onOpenUpcomingDetail?onOpenUpcomingDetail(item):onOpenDetail(item,detailMon,detailTeaching)}
          middle={item.groupMembers?<MarketDetailChip label={`${item.name}の中身を見る`} onClick={()=>onOpenItemDetail(item)}/>:item.type==='icon'?<MarketDetailChip label={`${item.name}の詳細を見る`} onClick={()=>onOpenItemDetail(item)}/>:item.giftOnly?<MarketDetailChip label={`${item.name}の手に入れ方を見る`} onClick={()=>onOpenItemDetail(item)}/>:item.type==='frame'&&frameCondition?<MarketDetailChip label={`${item.name}の買える条件を見る`} onClick={()=>onOpenItemDetail({...item,frameCondition})}/>:item.type==='item'?<><span className={`whitespace-nowrap text-[11px] font-black ${(ownedItems[item.id]||0)>0?'text-cyan-300':'text-slate-400'}`}>所持 {ownedItems[item.id]||0}</span>{item.desc&&<MarketDetailChip label={`${item.name}の効果を見る`} onClick={()=>onOpenItemDetail(item)}/>}</>:item.type==='costume'?<MarketDetailChip label={`${item.name}の詳細を見る`} onClick={()=>onOpenItemDetail(item)}/>:null}
        />}
        {showHeroProofExchange&&exchangeItem&&<MarketProductCard
          item={exchangeItem} owned={false} comingSoon={false}
          canBuy={proofHave>0&&!busy}
          disabled={purchaseProcessing}
          onZoom={()=>onZoomIcon(item)}
          onBuy={()=>openSheet({ item:exchangeItem, stackable:true, confirm:(count)=>onExchangeSoulRankRespec(count) })}
          middle={ownedMiddle(ownedItemCount(ownedItems,SOUL_RANK_RESPEC_ITEM_ID), item)}
        />}
      </React.Fragment>
    );
  };

  // ビートP交換所の品を、ほかの売り場と同じ商品カードの形にする。
  // 1回で2つ以上もらえる品は名前に「×数」を付け、詳細と確認の窓に「受け取り」を出す
  const beatPointItemOf = (offer) => {
    const base = offer.itemId ? (BREEDER_MARKET_ITEMS.find(item=>item.id===offer.itemId) || [HERO_PROOF_ITEM,HERO_PROOF_SHARD_ITEM].find(item=>item.id===offer.itemId) || null) : null;
    return { id:offer.id, name:offer.grantAmount>1?`${offer.name} ×${offer.grantAmount.toLocaleString()}`:offer.name, emoji:offer.emoji,
      icon:base?.icon, type:'item', currency:'beatPoint', cost:offer.cost, desc:(typeof assistantLifeItemDesc==='function'?assistantLifeItemDesc(base,true):base?.desc)||'', base };
  };

  const headerTitle = marketSection ? sectionMeta[marketSection].label : 'マーケット';
  const handleBack = ()=>{
    // MFバトルカードから入ったときは、その売り場から戻るとMFバトルカードのトップへ(マーケットの入口を通らない)
    if(marketSection&&!(initialSection&&marketSection===initialSection)){ goSection(null); return; }
    onBack();
  };

  // ビートP交換所の縦の形(2026-12-11 社長 r1211-034「選択欄が狭い」): 助手のひとこと・所持ビートPの帯・タブを品物の一覧と一緒に送り、
  //   タブだけ一覧の上に貼り付ける。前は上の3つ(タブ4列×3段)が固まって画面の半分を使い、品物が下の狭い枠でしか送れなかった。
  //   横の低い画面は左右2列の組み替え(左に帯とタブ・右に一覧)のまま
  const eventFlow = marketSection==='event' && !shortLandscape;
  // ビートP交換所の助手のひとことを、たたんでいるか(覚える名前は今までと同じ market:event)
  const [eventBubbleCollapsed,setEventBubbleCollapsed]=useBubbleCollapse('market:event');
  // 2026-12-11 社長「中途半端なマーケット画像出すくらいならないほうがよくない？」: ビートP交換所は市場の絵の帯をやめ、所持ビートPを細い1行に。
  //   助手のひとことをたたむ・開くボタンはその行の右へ(たたんだときに「開く」だけで1段使わない)。縦も横も同じ形
  const eventTopEl = <>
    {!eventBubbleCollapsed&&<div className="w-full max-w-md mx-auto mb-2"><AssistantBubble key="market-event" scene="market" compact collapseKey="market:event" collapseHidden condition="shopEvent"/></div>}
          <div data-market-balances data-market-event-balance-line className="mb-1 flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 pl-3 pr-1">
            <span data-market-balance="beatPoint" className="flex min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap">
              <span className="text-[11px] font-bold text-slate-400">{MARKET_CURRENCY_META.beatPoint.have}</span>
              {homeRefreshOn()?<MarketCoin c="beatPoint" size={18}/>:<span aria-hidden="true" className="text-[13px]">{MARKET_CURRENCY_META.beatPoint.emoji}</span>}
              <b className="text-[16px] font-black tabular-nums text-violet-100">{safeEventPoints.toLocaleString()}</b>
            </span>
            {typeof BubbleFoldButton==='function'&&<BubbleFoldButton open={!eventBubbleCollapsed} onToggle={()=>setEventBubbleCollapsed(!eventBubbleCollapsed)} size="sm" data-bubble-collapse={eventBubbleCollapsed?undefined:''}/>}
          </div>
  </>;
  // タブを替えたら、その品物の先頭から見せる(タブが貼り付いた所まで送ってあれば、タブのすぐ下へ戻す)
  const eventListRef = React.useRef(null);
  const eventTabsRef = React.useRef(null);
  React.useEffect(()=>{
    const list=eventListRef.current; if(!list) return;
    const tabsTop=eventFlow&&eventTabsRef.current?eventTabsRef.current.offsetTop:0;
    if(list.scrollTop>tabsTop) list.scrollTop=tabsTop;
  },[eventTab]);
  const assistantBubbleEl = <div className="shrink-0 w-full max-w-md mx-auto mb-2">{marketSection==='card'
        ? <AssistantBubble key="card-shop" assistantId="mua" line={cardShopLine.t} expression={cardShopLine.e} compact collapseKey="market:card"/>
        // 売り場ごとにひとことを変える(ダイヤが足りない話は、入口とダイヤショップだけ。2026-10-26)。key で売り場を替えたときに選び直す
        : <AssistantBubble key={`market-${marketSection||'top'}`} scene="market" compact collapseKey={`market:${marketSection||'top'}`} condition={({breeder:'shopBreeder',exchange:'shopExchange',event:'shopEvent'})[marketSection]||(Number.isFinite(CHEAPEST_GOLD_ITEM_COST)&&gold<CHEAPEST_GOLD_ITEM_COST?'lowGold':null)}/>}</div>;
  const balanceBarEl = marketSection&&marketSection!=='card' ? <MarketBalanceBar balances={
    marketSection==='diamond'?[{currency:'diamond',value:gold}]
    :marketSection==='breeder'?[{currency:'breederPoint',value:breederPoints}]
    :marketSection==='exchange'?[{currency:'psyche',value:psycheHave},{currency:'heroProofShard',value:shardHave},{currency:'heroProof',value:proofHave}]
    :[{currency:'beatPoint',value:safeEventPoints}]}/> : null;

  return (
    <div data-mh-screen data-card-shop-page={marketSection==='card'?'':undefined} className={SCREEN_SHELL_CLASS}>
      <ScreenHead title={headerTitle} accent="text-amber-400" onBack={handleBack}
        icon={marketSection&&!homeRefreshOn()?<span aria-hidden="true">{sectionMeta[marketSection].emoji}</span>:null}/>
      {marketSection!=='event'&&assistantBubbleEl}

      {/* マーケットの入口(2026-12-05 r1205-045・神殿の手本に当てはめた)。前は絵文字 + 名前 + 説明 + 所持 + 「›」の同じ札が4つと、
          紫〜水色のぼかしだった。市場の絵(HOME の看板の原本)を主役に置き、入口は屋台と同じ木の板にした:
          いちばん使うダイヤショップ(大きい板・ダイヤの印)→ 交換所(小さい板)。
          ダイヤショップの板の絵は、ゲームでダイヤを表す決まった印 💎(所持ダイヤと同じ)。円盤石は中の品の絵なので板には使わない(2026-12-06 社長 r1206-003 追記1)。所持は板の一言に1行で出す。
          板の字は短くし、正式な名前は aria-label に渡す(読み上げ・検査・撮る道具はそれで探す)。押した先は前と同じ。部品は 41-place-ui.jsx */}
      {!marketSection&&homeRefreshOn()&&<PlaceHero src="images/home-refresh/scenes/market.webp" pos="59% 70%" className="short w-full max-w-md mx-auto" style={{minHeight:'clamp(128px, 43vw, 164px)'}} data-market-hero/>}
      {!marketSection&&!homeRefreshOn()&&<PlaceHero src="images/home/market-scene.webp" pos="50% 42%" className="short w-full max-w-md mx-auto" data-market-hero/>}
      {!marketSection&&(()=>{
        // 所持数は9桁(1億)から縮めて出す(N5)。細かい数は各ショップの中の大きな欄で見られる
        const shops=[
          {key:'breeder',label:'ブリーダーP交換所',short:'ブリーダーP',sub:`所持 ${compactCount(breederPoints)}`},
          {key:'exchange',label:'アイテム交換所',short:'アイテム交換',sub:`プシュケー ${compactCount(ownedItemCount(ownedItems,BREAKTHROUGH_ITEM_ID))}`},
          {key:'event',label:'ビートP交換所',short:'ビートP',sub:`所持 ${compactCount(safeEventPoints)}`},
          ...(cardShop?[{key:'card',label:'MFバトルカード',short:'MFバトルカード',sub:`ビートP ${compactCount(cardShop.point)}`}]:[]),
        ];
        // 新しい見た目では、板にその店の品物を並べる(絵は今ある品物の絵のうち、128〜192px の軽い物。無い店は決まった印)
        const wares=(list,cls='')=><span className="mhr-shop">{list.filter(Boolean).map((src,i)=><img key={i} src={src} className={cls||undefined} alt="" draggable={false}/>)}</span>;
        const waresOf={
          breeder:()=>wares(['images/breeder-icons/mua.png','images/breeder-icons/dra.png'],'round'),
          exchange:()=><span className="mhr-shop" data-mark><GameMark id="shine" size={34}/><GameMark id="crown" size={34}/></span>,
          event:()=>wares(['images/song-art-thumbs/almagest.jpg','images/song-art-thumbs/altar-world-tree.jpg'],'jacket'),
          card:()=>wares(['images/home-refresh/home/card-back.webp','images/card-battle/packs/p1-thumb.webp'],'card'),
        };
        const tile=(x,shape,pic=homeRefreshOn()&&waresOf[x.key]?waresOf[x.key]():null)=><PlaceTile key={x.key} tone="wood" shape={shape} pic={pic} label={x.short} sub={x.sub} aria-label={x.label} data-market-section={x.key} onClick={()=>goSection(x.key)}/>;
        return <div data-market-top data-shops={shops.length} className={`w-full max-w-md mx-auto ${SCREEN_LIST_CLASS} flex-initial`}>
          <div data-market-top-list>
            <PlaceRow cols={1}>
              {tile({key:'diamond',label:'ダイヤショップ',short:'ダイヤショップ',sub:`所持 ${compactCount(gold)}`},'big',homeRefreshOn()?wares([ARK_DISC_ICON,MITARASHI_DISC_ICON,IBLIS_DISC_ICON]):<span aria-hidden="true" style={{fontSize:'clamp(26px,9vw,34px)',lineHeight:1}}>{MARKET_CURRENCY_META.diamond.emoji}</span>)}
            </PlaceRow>
            <PlaceRow cols={shops.length<=3?shops.length:2}>{shops.map(x=>tile(x,'small'))}</PlaceRow>
          </div>
        </div>;
      })()}

      {marketSection&&<>
        {/* カード売り場の所持ビートPは、タブの下へ(パックのタブはガチャポイントと同じ帯。2026-10-29 社長 案B) */}
        {marketSection!=='event'&&balanceBarEl}
        {marketSection==='event'&&!eventFlow&&<div className="mb-1 w-full max-w-md mx-auto shrink-0">{eventTopEl}</div>}
        {!eventFlow&&marketExchangeError&&!sheet&&<MarketNotice>{marketExchangeError}</MarketNotice>}
      </>}

      {marketSection==='diamond'&&<>
        <ScreenTabs value={activeDiamondTab} onChange={onSelectTab}
          items={diamondTabs.map(tab=>({id:tab.key,label:tab.label,color:'#0891b2'}))}/>
        <div className={SCREEN_LIST_CLASS}>
          {/* ダイヤショップは横長の札を2列(r1119-155 案B)。札を押すと詳しく見られ、値段のボタンで買う */}
          {diamondItems.length===0?<ScreenEmpty emoji="🛒" lines={['まだ商品がありません']}/>:<>
            <div data-market-row-grid className="grid grid-cols-2 gap-2 pb-4 max-[359px]:grid-cols-1 min-[900px]:grid-cols-3 [@media(orientation:landscape)_and_(max-width:760px)]:grid-cols-1">{diamondItems.map(item=>renderMarketItem(item,{row:true}))}</div>
          </>}
        </div>
      </>}

      {marketSection==='breeder'&&<>
        {renderSectionTabs('breeder')}
        <div className={SCREEN_LIST_CLASS}>
          {breederTabItems.length===0?<ScreenEmpty emoji="🛒" lines={['まだ商品がありません']}/>:<div className={MARKET_GRID_CLASS}>{breederTabItems.map(item=>renderMarketItem(item))}</div>}
        </div>
      </>}

      {marketSection==='exchange'&&<>
        {renderSectionTabs('exchange')}
        <div className={SCREEN_LIST_CLASS}>
        <div data-market-exchange-list className={MARKET_GRID_CLASS}>
          {exchangeTab==='psyche'&&itemExchangeItems.map(item=>renderMarketItem(item))}
          {exchangeTab==='proof'&&soulRankRespecItem&&renderMarketItem(soulRankRespecItem,{showBase:false,showHeroProofExchange:true})}
          {exchangeTab==='proof'&&(()=>{const shardExchange={...HERO_PROOF_ITEM, type:'item', currency:'heroProofShard', cost:HERO_PROOF_SHARD_PER_PROOF};return <MarketProductCard
            item={shardExchange}
            owned={false} comingSoon={false}
            canBuy={shardHave>=HERO_PROOF_SHARD_PER_PROOF&&!busy}
            disabled={purchaseProcessing}
            onZoom={()=>onZoomIcon(HERO_PROOF_ITEM)}
            onBuy={()=>openSheet({ item:shardExchange, stackable:true, confirm:(count)=>onExchangeHeroProof(count) })}
            middle={ownedMiddle(proofHave, HERO_PROOF_ITEM)}
          />;})()}
        </div>
        {homeRefreshOn()&&(exchangeTab==='psyche'?itemExchangeItems:[soulRankRespecItem,HERO_PROOF_ITEM]).filter(x=>x&&x.desc).slice(0,2).map(x=><p key={x.id} className="mhrc-use mt-2.5"><b>{x.name}</b><span>{helpWrap(x.desc)}</span></p>)}
        {/* 品が1〜2個で下が空くので、もう片方の交換で手に入る物を案内する(新しい見た目だけ) */}
        {homeRefreshOn()&&<button type="button" data-market-exchange-more onClick={()=>selectSectionTab('exchange',exchangeTab==='psyche'?'proof':'psyche')}>
          <ItemSeal id={exchangeTab==='psyche'?HERO_PROOF_ITEM.id:(itemExchangeItems[0]?.id||HERO_PROOF_ITEM.id)} className="is-row"/>
          <span><b>{exchangeTab==='psyche'?'勇者の証でも交換できます':'プシュケーでも交換できます'}</b><small>{exchangeTab==='psyche'?[soulRankRespecItem?.name,HERO_PROOF_ITEM.name].filter(Boolean).join('・'):itemExchangeItems.map(x=>x.name).slice(0,3).join('・')}</small></span>
        </button>}
        </div>
      </>}

      {marketSection==='card'&&cardShop&&(()=>{
        const tab=activeSectionTab('card');
        const cp=cardShop.point;
        return <>
          {renderSectionTabs('card', true)}
          {/* 一覧(mh-scroll)の外に置くので、横の画面では左の列(タブの下)に入る */}
          {tab==='pack'&&cardShop.onExchangeCatalog&&typeof CardShopGachaBand==='function'
            ?<CardShopGachaBand db={CARD_BATTLE_DATA} point={cp} gacha={cardShop.gacha} catalogs={cardShop.catalogs} collection={cardShop.collection} busy={busy||cardShop.busy} onExchangeCatalog={cardShop.onExchangeCatalog} onUseCatalog={cardShop.onUseCatalog}/>
            :tab==='tactics'&&typeof CardTacticsBand==='function'
              ?<CardTacticsBand point={cp} busy={busy||cardShop.busy} onBuy={cardShop.onBuyTactics} onExchange={cardShop.onExchangeTactics}/>
              :<MarketBalanceBar balances={[{currency:'cardPoint',value:cp}]}/>}
          <div ref={cardListRef} className={SCREEN_LIST_CLASS} data-card-shop data-card-shop-tab={tab}
            onClickCapture={(e)=>{ const el=e.target&&e.target.closest?e.target.closest(CARD_SHOP_ROW_ATTRS.map(k=>`[${k}]`).join(',')):null;
              const attr=el&&CARD_SHOP_ROW_ATTRS.find(k=>el.hasAttribute(k)); if (attr) cardPressedRowRef.current={ attr, value:el.getAttribute(attr) }; }}>
            {tab==='pack'&&<CardShopPacks db={CARD_BATTLE_DATA} point={cp} busy={busy||cardShop.busy} collection={cardShop.collection} onBuyPack={withCardShopMemo('pack',cardShop.onBuyPack)}/>}
            {/* 戦術カードのパック(97 の CardTacticsShop・2026-10-29 社長「戦術カードはマーケットで買えるようにして」) */}
            {tab==='tactics'&&typeof CardTacticsShop==='function'&&<CardTacticsShop point={cp} busy={busy||cardShop.busy} onBuy={cardShop.onBuyTactics}/>}
            {tab==='starter'&&<CardShopStarters db={CARD_BATTLE_DATA} point={cp} collection={cardShop.collection} busy={busy||cardShop.busy} starter={cardShop.starter} shop={cardShop.shop} onBuyStarter={withCardShopMemo('starter',cardShop.onBuyStarter)}/>}
            {/* 円盤石・アシストカードは、ビートP交換所と同じ物を同じ値段(1,500)で並べる(社長 台帳 #3405)。一覧はビートP交換所のものをそのまま引く */}
            {(tab==='disc'||tab==='assist')&&<div className={MARKET_GRID_CLASS}>
              {tab==='disc'&&RHYTHM_EVENT_POINT_SHOP_DISC_OFFERS.map(offer=>{
                const disc=BREEDER_MARKET_ITEMS.find(item=>item.id===offer.monsterId&&item.type==='disc');
                const mon=ALL_PLAYER_MONSTERS[offer.monsterId]||null;
                const item={ id:offer.id, name:offer.name, emoji:'💿', icon:disc?.icon, type:'disc', currency:'cardPoint', cost:offer.cost };
                const soon=offer.available===false; // まだ仲間にできない子(予告中)は近日追加。ダイヤショップとは別に、この札の available で開く(メロディー等はダイヤは近日・ここは販売中)
                const owned=isItemOwned({ id:offer.monsterId, type:'disc' });
                return <MarketProductCard key={offer.id} dataAttrs={{'data-card-shop-disc':offer.id}}
                  item={item} owned={owned} comingSoon={soon}
                  canBuy={!soon&&!owned&&cp>=offer.cost&&!busy}
                  disabled={purchaseProcessing}
                  onZoom={()=>onZoomIcon(disc||item)}
                  onBuy={()=>openSheet({ item, confirm:()=>cardShop.onExchange(offer),
                    rebirth:{monsterId:offer.monsterId,discIcon:disc?.icon||item.icon} })}
                  detail={mon}
                  onDetail={()=>mon&&onOpenDetail(disc||item,mon,null)}
                />;
              })}
              {tab==='assist'&&RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS.map(offer=>{
                const card=BREEDER_MARKET_ITEMS.find(item=>item.id===offer.cardId&&item.type==='assist');
                const teaching=TEACHING_CARDS.find(t=>t.id===offer.cardId)||null;
                const item={ id:offer.id, name:offer.name, emoji:'🃏', icon:card?.icon, type:'assist', currency:'cardPoint', cost:offer.cost };
                const owned=isItemOwned({ id:offer.cardId, type:'assist' });
                return <MarketProductCard key={offer.id} dataAttrs={{'data-card-shop-assist':offer.id}} ribbon={marketPartnerRibbon(offer.cardId)}
                  item={item} owned={owned} comingSoon={false}
                  canBuy={!owned&&cp>=offer.cost&&!busy}
                  disabled={purchaseProcessing}
                  onZoom={()=>onZoomIcon(card?{...card,name:offer.name}:item)}
                  onBuy={()=>openSheet({ item, confirm:()=>cardShop.onExchange(offer) })}
                  detail={teaching}
                  onDetail={()=>teaching&&onOpenDetail(card||item,null,teaching)}
                />;
              })}
            </div>}
          </div>
        </>;
      })()}

      {marketSection==='event'&&<>
        {!eventFlow&&renderSectionTabs('event', true)}
        <div ref={eventListRef} className={`${SCREEN_LIST_CLASS} relative`} data-market-event-flow={eventFlow?'':undefined}>
        {eventFlow&&<>
          {/* 2026-12-11 社長「中途半端なマーケット画像出すくらいならないほうがよくない？」: 市場の絵の帯をやめ、所持ビートPは細い1行に。
              助手のひとことをたたむ・開くボタンはその行の右へ(たたんだときに「開く」だけで1段使わない) */}
          {eventTopEl}
          {marketExchangeError&&!sheet&&<MarketNotice>{marketExchangeError}</MarketNotice>}
          {/* 送っても上に貼り付く。下の品物が透けないよう画面の地の色を敷く */}
          {/* 貼り付く前のタブの位置の目印(貼り付いたタブ自身の位置は送った量で動くので、こちらで測る) */}
          <div ref={eventTabsRef} aria-hidden="true" className="h-0"/>
          <div data-market-event-tabs-sticky className="sticky top-0 z-10 pt-1" style={{background:'var(--mh-bg, #0b1020)'}}>{renderSectionTabs('event', true)}</div>
        </>}
        {/* ビートPアップキャンペーン中の知らせ(2026-09-28)。開いたときの時刻で数え直す。
            品物の一覧の先頭に置く(上の固まった所に置くと、320×568 で品物が1段の半分しか見えなかった。2026-10-26 ダメダシくん) */}
        {(()=>{const campaign=typeof rhythmEventPointCampaignAt==='function'&&!rhythmLimitedEventAt(Date.now())?rhythmEventPointCampaignAt(Date.now()):null;
          return campaign?<MarketNotice tone="info" data-event-point-campaign>{homeRefreshOn()?<><GameMark id="beat" size={15} className="mr-1 inline-block align-[-3px]"/>{jaWrap(`${campaign.name}中：公開曲のビートPが${campaign.boost}倍${Number(campaign.targetBoost)>0?`(イベント曲は${campaign.targetBoost}倍)`:''}${Number(campaign.loopBoost)>0?`・${expeditionOn()?'演奏で遠征にたまる周':'演奏のクイック周回'}も${campaign.loopBoost}倍`:''}`)}<span className="inline-block whitespace-nowrap">{`（${rhythmEventJstText(Date.parse(campaign.displayEndAt||campaign.endAt))}まで）`}</span></>:jaWrap(`🎟️ ${campaign.name}中：公開曲のビートPが${campaign.boost}倍${Number(campaign.targetBoost)>0?`(イベント曲は${campaign.targetBoost}倍)`:''}${Number(campaign.loopBoost)>0?`・${expeditionOn()?'演奏で遠征にたまる周':'演奏のクイック周回'}も${campaign.loopBoost}倍`:''}（${rhythmEventJstText(Date.parse(campaign.displayEndAt||campaign.endAt))}まで）`)}</MarketNotice>:null;})()}
        {/* レジェンドブリーダー優待パスの手紙(2026-11-05)。Lv1000に届いていて、まだお話を見ていない人だけ。押すとお話が流れ、見たら優待パス還元になる */}
        {legendPassLetterAvailable&&typeof onReadLegendPassLetter==='function'&&(eventTab==='item'||eventTab==='material')&&
          <button type="button" data-legend-pass-letter onClick={onReadLegendPassLetter}
            className="mh-button mb-2 w-full rounded-xl border border-amber-300/70 bg-amber-400/15 px-3 py-2.5 text-[13px] font-black text-amber-100 active:scale-95">
            🎫 優待パスの手紙を読む
          </button>}
        <div data-event-point-shop data-event-point-tab={eventTab} className={MARKET_GRID_CLASS}>
          {(eventTab==='item'||eventTab==='material'||eventTab==='furniture')&&eventItemOffers.map(offer=>{
            const item=beatPointItemOf(offer);
            const grantText=`${offer.grantAmount.toLocaleString()}${offer.unit}`;
            // ダイヤの品は受け取る数が名前(ダイヤ ×300)に入っていて、持ち数は所持ダイヤと同じなので中段は空ける
            const middle=offer.kind==='diamond'
              ? null
              : ownedMiddle(ownedItemCount(ownedItems, offer.itemId), item.base?{...item.base,desc:item.desc,cost:offer.cost,currency:'beatPoint'}:null, {grantText});
            // 優待パス還元の札(2026-11-06 社長「画面ひどい」で作り直し): 帯は札の上のふちに横1行、品名の下に「いつもの交換(取り消し線)」と
            // 「優待パスの交換」を2行。どちらも折り返さない。段の高さは同じ一覧の札すべてでそろえる(legendPassSlot)。「値下げ」とは書かない
            const passNote=offer.legendPass?<>
              <span data-legend-pass-ribbon className="whitespace-nowrap rounded-full bg-amber-400 px-1.5 text-[9px] font-black leading-[14px] text-slate-900">優待パス還元</span>
              <span data-legend-pass-offer className="whitespace-nowrap text-[9px] font-bold text-slate-400 line-through tabular-nums">{offer.baseCost.toLocaleString()}P→{offer.baseGrantAmount.toLocaleString()}{offer.unit}</span>
              <span className="whitespace-nowrap text-[10px] max-[359px]:text-[9px] font-black text-amber-200 tabular-nums">{offer.cost.toLocaleString()}P→{offer.grantAmount.toLocaleString()}{offer.unit}</span>
            </>:null;
            const lifeNoteDef=offer.legendPass?null:lifeNoteOf(offer);
            const lifeNote=lifeNoteDef?<>
              <span data-market-life-mark className={`whitespace-nowrap rounded-full px-1.5 text-[9px] font-black leading-[14px] ${lifeNoteDef.tone==='f'?'bg-emerald-200 text-emerald-950':lifeNoteDef.tone==='p'?'bg-pink-300 text-pink-950':'bg-amber-400 text-slate-900'}`}>{lifeNoteDef.mark}</span>
              {lifeNoteDef.lines.map((t,i)=><span key={i} className={`whitespace-nowrap text-[10px] max-[359px]:text-[9px] font-bold tabular-nums ${i===1&&lifeNoteDef.tone!=='a'?'text-slate-400':'text-amber-200'}`}>{t}</span>)}
            </>:null;
            return <MarketProductCard key={offer.id} dataAttrs={{'data-event-point-offer':offer.id,...(/^peer_/.test(String(offer.itemId||''))?{'data-event-point-life-gift':offer.itemId}:{})}}
              item={item} owned={false} comingSoon={false}
              noteSlot={noteSlotOn} note={passNote||lifeNote}
              canBuy={safeEventPoints>=offer.cost&&!busy}
              disabled={purchaseProcessing}
              onZoom={()=>onZoomIcon(item)}
              onBuy={()=>openSheet({ item, stackable:true, countUnit:'回', grantAmount:offer.grantAmount, grantUnit:offer.unit,
                confirm:(count)=>onExchangeEventPoints?onExchangeEventPoints(offer,count):false })}
              middle={middle}
            />;
          })}
          {/* 交換できる円盤石(2026-09-29 ユーザー指示「進めて」で予告から交換へ)。1体につき1回。
              持っていれば「所持済み」になる(ダイヤショップの円盤石と同じ見え方)。
              絵と詳細はマーケットの円盤石(monsterId と同じid)とモンスター本体から引く */}
          {eventTab==='disc'&&RHYTHM_EVENT_POINT_SHOP_DISC_OFFERS.map(offer=>{
            const disc=BREEDER_MARKET_ITEMS.find(item=>item.id===offer.monsterId&&item.type==='disc');
            const mon=ALL_PLAYER_MONSTERS[offer.monsterId]||null;
            const item={ id:offer.id, name:offer.name, emoji:'💿', icon:disc?.icon, type:'disc', currency:'beatPoint', cost:offer.cost };
                const soon=offer.available===false; // まだ仲間にできない子(予告中)は近日追加。ダイヤショップとは別に、この札の available で開く(メロディー等はダイヤは近日・ここは販売中)
            const owned=isItemOwned({ id:offer.monsterId, type:'disc' });
            return <MarketProductCard key={offer.id} dataAttrs={{'data-event-point-disc':offer.id}}
              item={item} owned={owned} comingSoon={soon}
              canBuy={!soon&&!owned&&safeEventPoints>=offer.cost&&!busy}
              disabled={purchaseProcessing}
              onZoom={()=>onZoomIcon(disc||item)}
              onBuy={()=>openSheet({ item, confirm:()=>onExchangeEventPoints?onExchangeEventPoints(offer,1):false,
                rebirth:{monsterId:offer.monsterId,discIcon:disc?.icon||item.icon} })}
              detail={mon}
              onDetail={()=>mon&&onOpenDetail(disc||item,mon,null)}
            />;
          })}
          {/* 交換できるアシストカード(2026-10-03 ユーザー指示「ビート交換所に実装されてる円盤石と全アシカも追加して。全部1500ビートポイント」)。
              1枚につき1回。持っていれば「所持済み」(ダイヤショップのアシストカードと同じ見え方)。
              絵と効果は、cardId と同じidのアシストカード商品とアシストカードの教えから引く */}
          {eventTab==='assist'&&RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS.map(offer=>{
            const card=BREEDER_MARKET_ITEMS.find(item=>item.id===offer.cardId&&item.type==='assist');
            const teaching=TEACHING_CARDS.find(t=>t.id===offer.cardId)||null;
            const item={ id:offer.id, name:offer.name, emoji:'🃏', icon:card?.icon, type:'assist', currency:'beatPoint', cost:offer.cost };
            const owned=isItemOwned({ id:offer.cardId, type:'assist' });
            return <MarketProductCard key={offer.id} dataAttrs={{'data-event-point-assist':offer.id}} ribbon={marketPartnerRibbon(offer.cardId)}
              item={item} owned={owned} comingSoon={false}
              canBuy={!owned&&safeEventPoints>=offer.cost&&!busy}
              disabled={purchaseProcessing}
              onZoom={()=>onZoomIcon(card?{...card,name:offer.name}:item)}
              onBuy={()=>openSheet({ item, confirm:()=>onExchangeEventPoints?onExchangeEventPoints(offer,1):false })}
              detail={teaching}
              onDetail={()=>teaching&&onOpenDetail(card||item,null,teaching)}
            />;
          })}
          {/* マルチのスタンプ(2026-11-11 社長「いっぱい作って、カスタマイズできるようにしたい」「ビートPで買い足す」)。品と値段は 39-multi-stamp.jsx の表 */}
          {/* 新曲(2026-11-13)。有料の印を付けた曲だけ並ぶ。印が1曲も無ければタブも出ない(39-rhythm-song-owned.jsx) */}
          {eventTab==='song'&&<RhythmSongShopList points={safeEventPoints} busy={busy} disabled={purchaseProcessing} openSheet={openSheet} onExchange={onExchangeEventPoints} onZoomIcon={onZoomIcon}/>}
          {eventTab==='monsuc'&&typeof MonsucShopList==='function'&&<MonsucShopList points={safeEventPoints} busy={busy} disabled={purchaseProcessing} openSheet={openSheet} onExchange={onExchangeEventPoints}/>}
          {eventTab==='stamp'&&<MultiStampShopList points={safeEventPoints} busy={busy} disabled={purchaseProcessing} openSheet={openSheet} onExchange={onExchangeEventPoints} onZoomIcon={onZoomIcon}/>}
          {/* 交換できる助手の着替え(2026-10-03)。いまは売る服が無いので何も並ばない(タブも出ない)。
              服に price:{beatPoint:◯◯} を書くと、ここへ自動で並ぶ。1着につき1回、持っていれば「所持済み」 */}
          {eventTab==='costume'&&RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS.filter(offer=>offer.available!==false).map(offer=>{
            const costume=assistantCostumeById(offer.costumeId);
            const who=assistantById(offer.assistantId);
            const item={ id:offer.costumeId, name:offer.name, emoji:'👗', icon:costume?.icon, type:'costume', currency:'beatPoint', cost:offer.cost, desc:`${who?.name||''}の着替え。${costume?.desc||''}` };
            const owned=isItemOwned({ id:offer.costumeId, type:'costume' });
            return <MarketProductCard key={offer.id} dataAttrs={{'data-event-point-costume':offer.id}} previewIcon={previewIcon}
              item={item} owned={owned} comingSoon={false}
              canBuy={!owned&&safeEventPoints>=offer.cost&&!busy}
              disabled={purchaseProcessing}
              onZoom={()=>onZoomIcon(item)}
              onBuy={()=>openSheet({ item, confirm:()=>onExchangeEventPoints?onExchangeEventPoints(offer,1):false })}
              middle={item.desc?<MarketDetailChip label={`${offer.name}の説明を見る`} onClick={()=>onOpenItemDetail(item)}/>:null}
            />;
          })}
          {/* 交換できるアイコン(2026-10-04)。ハロウィン・ナイトの衣装の8表情を1つにまとめて1000P。イベント中だけ並ぶ。
              どれか1つでも持っていれば「所持済み」。中身は「中身を見る」で確かめられる */}
          {eventTab==='icon'&&RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS.filter(offer=>offer.available!==false).map(offer=>{
            const members=offer.memberIds.map(id=>BREEDER_MARKET_ITEMS.find(m=>m.id===id)).filter(Boolean);
            const item={ ...members[0], name:offer.name, groupMembers:members, groupId:offer.groupId, type:'icon', currency:'beatPoint', cost:offer.cost };
            const owned=isItemOwned({ id:members[0]?.id, type:'icon' });
            return <MarketProductCard key={offer.id} dataAttrs={{'data-event-point-icon':offer.id}} previewIcon={previewIcon}
              item={item} owned={owned} comingSoon={false}
              canBuy={!owned&&safeEventPoints>=offer.cost&&!busy}
              disabled={purchaseProcessing}
              onZoom={()=>onZoomIcon(item)}
              onBuy={()=>openSheet({ item, confirm:()=>onExchangeEventPoints?onExchangeEventPoints(offer,1):false })}
              middle={<MarketDetailChip label={`${item.name}の中身を見る`} onClick={()=>onOpenItemDetail(item)}/>}
            />;
          })}
          {/* 交換できるプロフィールフレーム(2026-10-03)。いまは売る枠が無いので何も並ばない(タブも出ない)。
              枠に unlock:{shop:'beatPoint',cost} を書くと、ここへ自動で並ぶ。1枚につき1回、持っていれば「所持済み」 */}
          {eventTab==='frame'&&RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS.map(offer=>{
            const frame=profileFrameById(offer.frameId);
            const item={ id:offer.frameId, name:offer.name, emoji:'🖼️', type:'frame', currency:'beatPoint', cost:offer.cost, desc:frame?.desc||'' };
            const owned=isItemOwned({ id:offer.frameId, type:'frame' });
            // 買える条件つきのフレーム(2026-10-03)。条件を達成するまでは札を出して買えない
            const frameCondition=frameConditionOf?frameConditionOf(offer.frameId,'beatPoint'):null;
            const frameLocked=!!frameCondition&&!frameCondition.met&&!owned;
            const detailItem=frameCondition?{...item,frameCondition}:item;
            return <MarketProductCard key={offer.id} dataAttrs={{'data-event-point-frame':offer.id}} previewIcon={previewIcon}
              item={item} owned={owned} comingSoon={frameLocked} comingSoonLabel={frameLocked?(profileFrameConditionShort(frame,'beatPoint')||'条件を達成すると買えます'):undefined}
              canBuy={!owned&&!frameLocked&&safeEventPoints>=offer.cost&&!busy}
              disabled={purchaseProcessing}
              onZoom={()=>onZoomIcon(item)}
              onBuy={()=>openSheet({ item, confirm:()=>onExchangeEventPoints?onExchangeEventPoints(offer,1):false })}
              middle={(item.desc||frameCondition)?<MarketDetailChip label={`${offer.name}の説明を見る`} onClick={()=>onOpenItemDetail(detailItem)}/>:null}
            />;
          })}
          {/* 近日公開予定の円盤石(2026-09-28)。予告だけで、交換ボタンは出さない。
              ダイヤショップより先にここで公開する(ユーザー指示「新モンスター先行実装はビートポイントから」)ので「先行公開予定」と出す。
              絵はマーケットの円盤石(monsterId と同じid)から引き、ダイヤショップと同じ見え方にする。
              ほかのショップと同じく、絵を押すと大きく見られ、「詳細」で中身を開ける
              (2026-09-28 ユーザー指摘「押してもアップにならない」「詳細ボタンがない」「他のショップとあわせて」) */}
          {eventTab==='disc'&&RHYTHM_EVENT_POINT_SHOP_COMING_SOON.map(offer=>{
            const disc=BREEDER_MARKET_ITEMS.find(item=>item.id===offer.monsterId&&item.type==='disc');
            const item={ id:offer.id, name:offer.name, emoji:'💿', icon:disc?.icon, type:'disc', currency:'beatPoint', cost:offer.cost };
            return <MarketProductCard key={offer.id} dataAttrs={{'data-event-point-coming-soon':offer.id}}
              item={item} comingSoon comingSoonLabel="先行公開予定"
              onZoom={()=>onZoomIcon(disc||item)}
              detail={disc&&onOpenUpcomingDetail?disc:null}
              onDetail={()=>disc&&onOpenUpcomingDetail&&onOpenUpcomingDetail(disc)}
            />;
          })}
        </div>
      </div></>}

      {sheet&&shellWindow(<MarketPurchaseSheet
        item={sheet.item}
        balance={balanceOf(marketCurrencyOf(sheet.item))}
        stackable={!!sheet.stackable}
        countUnit={sheet.countUnit||'個'}
        grantAmount={sheet.grantAmount||0}
        grantUnit={sheet.grantUnit||''}
        maxCount={sheet.maxCount}
        quantity={sheetQuantity}
        onQuantity={setSheetQuantity}
        pending={sheetPending||purchaseProcessing}
        error={marketExchangeError}
        onConfirm={confirmSheet}
        onCancel={closeSheet}
      />)}
      {rebirth&&<DiscRebirthFx mon={ALL_PLAYER_MONSTERS[rebirth.monsterId]} discIcon={rebirth.discIcon} onClose={()=>setRebirth(null)}/>}
    </div>
  );
}
