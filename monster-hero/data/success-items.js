// モンヒロサクセスのアイテムの表(id・名前・効果・絵)(2026-11-12 クラフトくん)
// 名前と効果は参考のものをそのまま(社長 2026-11-12・博士だけイッサ博士)。出どころ:
//   docs/progress/player-raise/ITEMS-REF.md(持ちこみ12種)/ TOURNAMENT.md §14(砂時計2種)/ VIDEO-REF.md(修行チケット)
// 一覧と説明: docs/progress/player-raise/art/ITEMS.md。絵は tools/success/item-icons.js が作る(元の SVG は tools/art-sources/success/items/)。
//
// ★いまは index.html から読まれず、誰にも見えない(画面は回2・回3)。保存キーも持たない。
// ★kind: retry = 大会に負けたときのやり直し / start = 始める前に効く(持ちこみ) / use = 育成中にも使える(持ちこみ) / ticket = 修行に使う
//   社長「始める前に効く物と育成中に使う物は色で分ける」→ 画面は kind で色を分ける。
(function (root) {
  'use strict';
  const SUCCESS_ITEMS = Object.freeze([
    { id: 'hourglass', name: '時渡りの砂時計', kind: 'retry', image: 'images/success/items/hourglass.webp?v=1e5ab4654a87',
      text: '時を戻すとの言い伝えがある砂時計。バトルに敗北したときにやり直せる(同じ相手)' },
    { id: 'hourglass-rainbow', name: '虹の時渡りの砂時計', kind: 'retry', image: 'images/success/items/hourglass-rainbow.webp?v=9448e3bc78b2',
      text: '時を戻すとの言い伝えがある虹の砂時計。敗北したとき相手を変えてやり直せる' },
    { id: 'doctor-guidebook', name: '博士の導き書', kind: 'start', image: 'images/success/items/doctor-guidebook.webp?v=9c9779f94020',
      text: 'イッサ博士の大事な書類。1度、イッサ博士が現れる' },
    { id: 'doctor-loupe', name: '博士のルーペ', kind: 'use', image: 'images/success/items/doctor-loupe.webp?v=ecd34e18841a',
      text: 'イッサ博士のお気に入りのルーペ。博士の実験が成功する' },
    { id: 'meeting-misanga', name: '出会いのミサンガ', kind: 'start', image: 'images/success/items/meeting-misanga.webp?v=8458277d885c',
      text: '交流を増やすといわれているミサンガ。ようす「イベントメーカー」を付ける' },
    { id: 'weekly-training', name: '週刊!トレーニング', kind: 'start', image: 'images/success/items/weekly-training.webp?v=17836b73e4a4',
      text: 'トレーニングのハウツー雑誌。ようす「トレーニング得意」を付ける' },
    { id: 'training-hachimaki', name: '修行のハチマキ', kind: 'start', image: 'images/success/items/training-hachimaki.webp?v=a6927fc05ac2',
      text: '頭に巻くと気合いが入るハチマキ。ようす「修行得意」を付ける' },
    { id: 'bond-charm', name: '縁結びのお守り', kind: 'start', image: 'images/success/items/bond-charm.webp?v=16e33c9f6a25',
      text: '良縁に恵まれるといわれているお守り。ようす「スターの素質○」を付ける' },
    { id: 'momo-kibidango', name: 'モモのキビダンゴ', kind: 'start', image: 'images/success/items/momo-kibidango.webp?v=f87d36034d1d',
      text: '食べるとスタミナがつくキビダンゴ。体力の最大値が初めから上がる' },
    { id: 'uketsugi-grass', name: '受け継ぎ草', kind: 'start', image: 'images/success/items/uketsugi-grass.webp?v=0da8719e70b2',
      text: '伝授でいい結果を残せると噂される草。ようす「受け継ぐ魂」を付ける' },
    { id: 'garoe-veggie-juice', name: 'ガロエ印の野菜ジュース', kind: 'use', image: 'images/success/items/garoe-veggie-juice.webp?v=9a31666cd5a6',
      text: '持ち込むと育成中にも使用できる。体力を完全に回復する' },
    { id: 'akusamasan', name: '悪様散', kind: 'use', image: 'images/success/items/akusamasan.webp?v=5a8e9703fd58',
      text: '持ち込むと育成中にも使用できる。悪いようすを治して、体力を回復する' },
    { id: 'breeder-license', name: 'ブリーダーライセンス', kind: 'use', image: 'images/success/items/breeder-license.webp?v=910fac6ed07e',
      text: '持ち込むと育成中にも使用できる。忠誠度が一定数上がる' },
    { id: 'oily-pack', name: 'オイリーパック', kind: 'use', image: 'images/success/items/oily-pack.webp?v=2e5d322f2de1',
      text: 'オイリーオイル（大）2個と夏美草1個のセット。持ち込むと中身がそのまま育成中の持ち物に入る' },
    { id: 'training-ticket', name: '修行チケット', kind: 'ticket', image: 'images/success/items/training-ticket.webp?v=d28200116230',
      text: '修行に使うチケット。大会などでもらえる' },
    // 距離の汁(大会の賞品・2026-11-15 r1115-055)。汁ごとに色を分けた小瓶。画面の持ち物の絵は 56-monhero-success-main.jsx の MSX_ITEM_ICON
    { id: 'elixir-red', name: '赤汁', kind: 'use', image: 'images/success/items/elixir-red.webp?v=1f2d9ef4961d', text: '赤色の秘薬。使ったターンの修行で、零の間合いの技を覚えやすくなる' },
    { id: 'elixir-orange', name: '橙汁', kind: 'use', image: 'images/success/items/elixir-orange.webp?v=125989808409', text: '橙色の秘薬。使ったターンの修行で、近の間合いの技を覚えやすくなる' },
    { id: 'elixir-green', name: '緑汁', kind: 'use', image: 'images/success/items/elixir-green.webp?v=04739c83e833', text: '緑色の秘薬。使ったターンの修行で、中の間合いの技を覚えやすくなる' },
    { id: 'elixir-blue', name: '藍汁', kind: 'use', image: 'images/success/items/elixir-blue.webp?v=10cd02d96be2', text: '藍色の秘薬。使ったターンの修行で、遠の間合いの技を覚えやすくなる' },
  ].map(Object.freeze));
  const api = { SUCCESS_ITEMS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SUCCESS_ITEMS = SUCCESS_ITEMS;
})(typeof window !== 'undefined' ? window : globalThis);
