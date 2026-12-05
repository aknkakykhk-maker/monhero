// 「虹の超越の実」がマーケットに1000プシュケーで常設されているか。
const { loadDyeModule } = require('../harness');
const api = loadDyeModule();
const assert = (condition, message) => { if (!condition) throw new Error(message); console.log(`OK: ${message}`); };

const fruit = api.BREEDER_MARKET_ITEMS.find(item => item.id === api.RAINBOW_TRANSCEND_FRUIT_ITEM_ID);
assert(fruit && fruit.type === 'item' && fruit.cost === 1000 && fruit.currency === 'psyche', '既存IDの虹の超越の実を1000プシュケーで販売する');
assert(fruit.available !== false && fruit.shop !== false, '常設かつ購入回数制限なしで表示する');
assert(fruit.desc === 'どの種族のマスモンにも使える。1個で超越ポイント+1', '指定された効果説明を表示する');

const before = { [api.BREAKTHROUGH_ITEM_ID]:2500, [api.RAINBOW_TRANSCEND_FRUIT_ITEM_ID]:2, legacy:7 };
const first = api.buildMarketItemPurchase({ item:fruit, gold:55, ownedItems:before });
assert(first.ok && first.gold === 55 && first.ownedItems[api.BREAKTHROUGH_ITEM_ID] === 1500 && first.ownedItems[fruit.id] === 3, '1購入でプシュケーだけ1000減り虹の実が1増える');
const second = api.buildMarketItemPurchase({ item:fruit, gold:55, ownedItems:first.ownedItems });
assert(second.ok && second.ownedItems[api.BREAKTHROUGH_ITEM_ID] === 500 && second.ownedItems[fruit.id] === 4, '購入済み扱いにせず連続購入できる');
const shortage = api.buildMarketItemPurchase({ item:fruit, gold:999999, ownedItems:second.ownedItems });
assert(!shortage.ok && shortage.gold === 999999 && shortage.ownedItems === second.ownedItems, '1000未満ではプシュケーも実も変更しない');
assert(second.ownedItems.legacy === 7 && before[api.BREAKTHROUGH_ITEM_ID] === 2500 && before[fruit.id] === 2, '既存所持品と入力データを壊さない');

const tenBefore = { ...before, [api.BREAKTHROUGH_ITEM_ID]:12500 };
const ten = api.buildMarketItemPurchase({ item:fruit, gold:55, ownedItems:tenBefore, quantity:10 });
assert(ten.ok && ten.cost === 10000 && ten.quantity === 10 && ten.ownedItems[api.BREAKTHROUGH_ITEM_ID] === 2500 && ten.ownedItems[fruit.id] === 12, '10個を1回の購入で10000プシュケーと交換する');
const tooMany = api.buildMarketItemPurchase({ item:fruit, ownedItems:before, quantity:3 });
assert(!tooMany.ok && tooMany.ownedItems === before, '所持2500プシュケーでは3個を購入できない');

const diamondItem = api.BREEDER_MARKET_ITEMS.find(item => item.id === 'unique_skill_reset_ticket');
const diamond = api.buildMarketItemPurchase({ item:diamondItem, gold:1500, ownedItems:before });
assert(diamond.ok && diamond.currency === 'diamond' && diamond.gold === 500 && diamond.ownedItems[diamondItem.id] === 1 && diamond.ownedItems[api.BREAKTHROUGH_ITEM_ID] === 2500, '既存ダイヤ商品は従来どおりダイヤを消費する');

const source = require('fs').readFileSync(require('path').join(__dirname, '../../monster-hero/src/game-system.jsx'), 'utf8');
// 2026-09-28「ショップの作りを全部統一して」で、詳細と個数選択はマーケット共通の部品
// (MarketItemDetail / MarketPurchaseSheet)になった。通貨の呼び名は MARKET_CURRENCY_META が1か所で決める
assert(api.marketPriceText(fruit) === '1,000プシュケー' && api.marketPriceText(diamondItem) === '1,000ダイヤ', '詳細は商品通貨に応じてプシュケー・ダイヤを表示する');
assert(source.includes("onBuy={()=>openSheet({ item, stackable:item.type==='item'&&!item.perk, confirm:(count)=>onBuy(item,count),") && source.includes('const [sheetQuantity,setSheetQuantity]=useState(1);') && source.includes("psyche:         Object.freeze({ have:'虹のプシュケー', label:'虹のプシュケー'") && source.includes('{meta.label}が足りません'), '価格タップは購入せず個数選択を初期値1で開き、不足を表示する');
// 2026-10-19 数を直接打ち込める欄を足した(2026-10-20 に CountInput として切り出し、ほかの数を選ぶ所でも使う)
assert(source.includes('MAX（{safeMax.toLocaleString()}{unit}）') && source.includes('onClick={()=>setCount(count-10)}') && source.includes('onClick={()=>setCount(count+10)}')
  && source.includes('<CountInput value={count} max={safeMax} onChange={setCount} unit={unit}'), '個数選択に±1・±10・MAXと、数を打ち込む欄(CountInput)を用意する');
// 「🌈 プシュケー」「×1,000」の2行表示は、カード内で折り返されて窮屈だったため1行表示へ改めた。
// ダイヤ購入(amber)と紛れないよう、プシュケー購入だけボタン色を変えて区別する。
assert(!source.includes('🌈 プシュケー</span>'), 'プシュケー価格をカード内で2行に折り返していない(窮屈になるため)');
// 2026-12-06 r1206-003: 買うボタンを板(下のべた影・押すと沈む mh-market-buybtn)にした。色の区別はそのまま
assert(source.includes("usesPsyche?'bg-fuchsia-600 text-white mh-market-buybtn psyche':'bg-amber-500 text-black mh-market-buybtn'"), 'プシュケー価格のボタンをダイヤ購入と別の色で区別する');

(async () => {
  const storage = { mh_gold:55, mh_owned_items:before };
  let failItems = true;
  const setValue = async (key, value) => { if (key === 'mh_owned_items' && failItems) { failItems = false; return; } storage[key] = value; };
  const getValue = async key => storage[key];
  const saved = await api.saveMarketBalances(55, before, first.gold, first.ownedItems, getValue, setValue);
  assert(!saved && storage.mh_gold === 55 && storage.mh_owned_items === before, '片方の保存失敗時は両方を購入前へ戻す');
})().catch(error => { console.error(error); process.exitCode = 1; });
