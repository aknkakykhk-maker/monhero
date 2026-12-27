// モンヒロサクセスのアシスト効果(モンサク専用)の表(第3版・2026-11-14 開発部 クラフトくん9)
// 案: docs/progress/player-raise/ASSIST-V3.md(第2版は ASSIST.md・TITLES.md §2)
//
// ★社長 2026-11-14:
//   ・「参考資料のアシスト効果で使えそうなのは全部入れて。オリジナルはオリジナルで残していい」
//     → 参考(docs/reference/line-mf/assist-effects.json)のうち今のモンサクに当てはまる物を全部入れた。名前は参考の呼び方
//       (今のオリジナルと中身が同じ物は1つにまとめ、id はそのまま)。オリジナルは名前もそのまま残した
//   ・条件つき(血統・オーラ・モン類)は入れない
//   ・「%は細かくポイントで上げられてもいい」→ 段1〜5 をやめて「目盛り」(1目盛りずつ ＋/−)。満タンの値段は第2版の約半分・1体8種類まで
// ★仕組みが無いので入れなかった物(上限アップ・EXトレ・モン類Lv・ノラモン など)は ASSIST-V3.md §1d
//
//   id    … 英小文字だけ(保存枠の子の assists:[{ id, lv, n }] に入る。第2版の id は変えない)
//   type  … with(いっしょ型: その子が集まったトレーニングでだけ・重なる)/ self(その子自身)/
//           stay(いるだけ型: 編成でいちばん大きい1つだけ)/ battle(試合型: いるだけ型と同じく1つだけ。育てる子の大会の試合で効く)
//   scene … 画面で並べる組(SCENES)/ ref … 参考にある物(true)かオリジナル(false)
//   max   … 目盛りの数 / pt … 1目盛りの値段(表 PT から入る)/ unit … 1目盛りの効き目
//   v     … 目盛り1〜max の効き目(unit × 目盛り。試合型は第2版の段の数字)/ cost … 目盛り1〜max を取るのに要るポイント(合計)
//   text  … 説明の1行。{v} に効き目が入る / v2 … 第2版の段1〜5 の効き目(古い子の段を目盛りに読み替える)
//   from  … core(いつでも取れる)/ hint(お話のひらめきで候補に出る)/ buff … 試合型だけ: 目盛りごとの対戦の芯の buffs
(function (root) {
  'use strict';

  const fz = (o) => Object.freeze(o);
  // タブ(社長 2026-11-14「いつ・どこで効くかが一目で分かる名前に」): 効く場面の名前・育成で出会う順
  const SCENES = Object.freeze([
    ['train', 'トレーニング全般'], ['stat', '能力別トレーニング'], ['aid', '助手のトレーニング'], ['team', '編成・親密度'], ['start', '育成スタート'],
    ['care', '休養・体調'], ['shugyo', '修行'], ['event', 'イベント・博士'], ['cup', '大会'], ['battle', '大会の試合'],
  ].map(([key, name]) => fz({ key, name })));

  const STAT = [['pow', 'ちから'], ['wise', 'かしこさ'], ['hit', '命中'], ['eva', '回避'], ['tough', '丈夫さ'], ['life', 'ライフ']];
  const STAT_ICON = { pow: '🏋️', wise: '📖', hit: '🎯', eva: '👣', tough: '🛡️', life: '❤️' };
  const r3 = (x) => Math.round(x * 1000) / 1000;


  // ---- 書き方の型(社長 2026-11-14「みんな同じような書き方に」「点・段は使わない」)----
  //   文頭は効く場面(いっしょにトレーニングしたとき/〜に来たとき/このモンスターが〜/編成にいるだけで)。{v} に k の書き方の数字が入る
  //   k … grow 伸び(上がる量の補正に足す)「+5%」/ rate 確率に足す「確率+5%」/ rateDown 確率から引く「確率−5%」/
  //       mul その量を割合で増やす「+5%」/ cut その量を割合で減らす「−5%」/ hard 確率を割合で減らす「◯◯しにくさ +5%」/
  //       val 値「+5」/ cnt 回数など「+1回」(cu が単位)/ on 1つだけ「あり」(社長 2026-11-14「×より%のほうがよくない?」)
  const T1 = 'いっしょにトレーニングしたとき、'; const ST = '編成にいるだけで、';
  const W = {
    sokoji: ['grow', T1 + '能力の上がる量 {v}'], kizuna: ['grow', T1 + '能力の上がる量 {v}(忠誠度100のとき。忠誠度50なら半分)'],
    hirameki: ['rate', T1 + '大成功の確率 {v}'], ochitsuki: ['hard', T1 + '失敗しにくさ {v}'], itawari: ['cut', T1 + '減る体力 {v}'],
    ninzu: ['grow', T1 + '3体以上集まっていれば能力の上がる量 さらに {v}'], trainlv: ['cnt', T1 + 'トレーニングLv {v}(Lv5まで)', 'Lv'],
    gyakkyo: ['cnt', '成長のピークの外で' + T1 + 'トレーニングLv {v}(Lv5まで)', 'Lv'],
    hagemi: ['grow', T1 + '賞金の合計が多いほど能力の上がる量 {v}(18,000G のとき)'],
    haru: ['grow', '3〜5月に' + T1 + '能力の上がる量 {v}'], natsu: ['grow', '6〜8月に' + T1 + '能力の上がる量 {v}'],
    aki: ['grow', '9〜11月に' + T1 + '能力の上がる量 {v}'], fuyu: ['grow', '12〜2月に' + T1 + '能力の上がる量 {v}'],
    ninkigreat: ['rate', T1 + '人気が高いほど大成功の確率 {v}(人気100のとき)'], challenge: ['rate', T1 + '取った称号1つにつき大成功の確率 {v}'],
    tsuika: ['rate', T1 + 'あとからどれか1つの能力がさらに +5〜99 になる確率 {v}'], kaifuku: ['val', T1 + 'トレーニングのあと体力 {v}'],
    atooshi: ['grow', 'このモンスターの一番高い能力のトレーニングにいっしょに来たとき、能力の上がる量 {v}'],
    miharu: ['hard', T1 + 'サボりにくさ {v}'], kibarashi: ['cut', T1 + 'たまるストレス {v}'],
    kunpow: ['grow', '「ちから」のトレーニングにいっしょに来たとき、能力の上がる量 {v}'], kunwise: ['grow', '「かしこさ」のトレーニングにいっしょに来たとき、能力の上がる量 {v}'],
    kunhit: ['grow', '「命中」のトレーニングにいっしょに来たとき、能力の上がる量 {v}'], kuneva: ['grow', '「回避」のトレーニングにいっしょに来たとき、能力の上がる量 {v}'],
    kuntough: ['grow', '「丈夫さ」のトレーニングにいっしょに来たとき、能力の上がる量 {v}'], kunlife: ['grow', '「ライフ」のトレーニングにいっしょに来たとき、能力の上がる量 {v}'],
    kaketsuke: ['rate', 'このモンスターが一番得意なトレーニングに来る確率 {v}(45%まで)'], shutsugen: ['rateDown', 'このモンスターがトレーニングに来ない確率 {v}(はじめは15%)'],
    shuugou: ['rate', ST + 'ほかのモンスターが、一番集まっているトレーニングへ移る確率 {v}'],
    shitashi: ['val', 'このモンスターの初めの親密度 {v}'], tagpow: ['grow', 'このモンスターが友情タッグになったとき、タッグの強さ {v}'],
    hitonatsu: ['mul', ST + 'みんなの親密度の上がり {v}(このモンスターの初めの親密度も +{start})'], nakayoshi: ['val', T1 + 'このモンスターの親密度の上がり {v}'],
    shitsuke: ['mul', ST + '褒める・叱るで上がる忠誠度 {v}'],
    shoki: ['val', ST + '育成の初めの6つの能力 {v}'], genkai: ['rate', ST + '編成のモンスターが上げる能力の上限 {v}(はじめは20%)'], ticket0: ['cnt', ST + '育成の初めの修行チケット {v}', '枚'], tairyoku: ['val', ST + '育成の初めの体力の上限 {v}'],
    kuishinbo: ['mul', ST + '大会のあとのごはんの効き目 {v}'],
    trchance: ['rate', ST + '遊んだとき「ひらめき」(次のトレーニングの大成功の確率 +10%)になる確率 {v}'],
    shchance: ['rate', ST + '遊んだとき「修行の気合い」(次の修行で上がる能力 +20%)になる確率 {v}'],
    gussuri: ['mul', ST + '休んだときの体力の回復 {v}'], asobi: ['mul', ST + '遊んだときの体力の回復と甘え度の上がり {v}'],
    tsukisoi: ['rate', ST + '通院で治る確率 {v}'], genki: ['hard', ST + 'けが・病気・家出になりにくさ {v}'],
    shugyo: ['mul', ST + '修行で上がる能力の合計 {v}(一番最後にかける)'], shugyotoku: ['val', ST + '修行で上がる能力 それぞれ {v}(修行効果アップの前に足す)'],
    waza: ['rate', ST + '修行で技を覚える確率 {v}'], chokyo: ['cnt', ST + '超修行できる回数 {v}', '回'],
    wazakazu: ['grow', ST + '覚えた技1つにつき修行の能力の上がる量 {v}'], shugyohp: ['cut', ST + '修行で減る体力 {v}'],
    aptq: ['rate', ST + '修行で間合いの適性が上がる確率 {v}(はじめは10%)'],
    shokin: ['mul', ST + '大会の賞金 {v}'], ikioi: ['rate', ST + '賞金の合計が多いほどトレーニングの大成功の確率 {v}(18,000G のとき)'],
    ninki: ['mul', ST + '人気の上がり {v}'], kokoroe: ['mul', ST + '大会に勝ったときの能力ポイント {v}'],
    ticket: ['rate', ST + '賞金ランクが1段上がったとき修行チケットがもう1枚もらえる確率 {v}'], rivaldamashii: ['mul', ST + 'ライバルに勝ったときのごほうび(全能力) {v}'],
    event: ['mul', ST + 'イベントで上がる能力 {v}'], peak: ['cnt', ST + 'ピークの伸びが、成長のピークのあとも {v} 続く', 'ターン'],
    yobimizu: ['rate', ST + '編成のモンスターとのイベントが起きる確率 {v}'], mejirushi: ['rate', ST + 'イッサ博士が来る確率(1ターンごと) {v}'],
    joshu: ['rate', ST + 'イッサ博士の実験が成功する確率 {v}'],
    aidcome: ['rate', ST + '助手がトレーニングに来る確率 {v}(はじめは60%)'], aidtrain: ['grow', ST + '助手が来たトレーニングの能力の上がる量 {v}'],
    aidluck: ['rate', ST + '助手が来たトレーニングの大成功の確率 {v}'], aidtrust: ['mul', ST + '助手が来たトレーニングで忠誠度の効き目 {v}'],
    aidkeisho: ['on', '助手が来たトレーニングでは、このモンスターが来ていなくても「いっしょにトレーニングしたとき」に能力の伸びを上げる効果が効く(何体いても足し合わせ)'],
    gatsu: ['val', ST + '大会の試合の初めのガッツ {v}'], miseba: ['rate', ST + '大会の試合で会心が出る確率 {v}'],
    mitate: ['rateDown', ST + '大会の試合で相手の攻撃が当たる確率 {v}'], kensho: ['hard', ST + '大会の試合で技の外れにくさ {v}'],
    mimamori: ['rate', ST + '大会の試合の最初の攻撃が当たる確率 {v}', null, ST + '大会の試合の最初の攻撃が当たる確率 {v}・言うことを聞かない番も出ない'],
  };
  // ★コスト(1目盛りの値段・ポイント)の表(2026-11-15 r1115-107 社長「遊びながらのバランス調整はこの先も出る」)。値段はこの表1か所だけ。
  //   効果id → 1目盛りの値段。満タンの値段 = 値段 × 目盛りの数。効果を足すときはここにも1つ(無いと読み込みで止まる)
  //   ★保存してある目盛り(n)は値段を見ずに読む(fromSaved)。値段を上げても下げても、取った目盛りは減らない
  //   2026-11-15 r1115-129 社長: 限られた場面で効く トレ効果アップ・春夏秋冬・励 は、ふつうのトレ効果アップより安く(2 → 1)
  const PT = Object.freeze({
    sokoji: 4, kizuna: 5, hirameki: 7, ochitsuki: 7, itawari: 3, ninzu: 5, trainlv: 35, gyakkyo: 40, hagemi: 1, haru: 1,
    natsu: 1, aki: 1, fuyu: 1, ninkigreat: 3, challenge: 13, tsuika: 4, kaifuku: 4, atooshi: 5, miharu: 3, kibarashi: 4,
    kunpow: 3, kunwise: 3, kunhit: 3, kuneva: 3, kuntough: 3, kunlife: 3, kaketsuke: 4, shutsugen: 3, shuugou: 6, shitashi: 2,
    tagpow: 5, hitonatsu: 7, nakayoshi: 8, shitsuke: 3, shoki: 7, ticket0: 40, tairyoku: 4, kuishinbo: 2, trchance: 4, shchance: 4,
    gussuri: 2, asobi: 2, tsukisoi: 3, genki: 2, shugyo: 3, shugyotoku: 5, waza: 5, chokyo: 50, wazakazu: 10, shugyohp: 3,
    aptq: 4, shokin: 2, ikioi: 4, ninki: 2, kokoroe: 3, ticket: 4, rivaldamashii: 4, event: 5, peak: 25, yobimizu: 5,
    mejirushi: 8, joshu: 7, aidcome: 3, aidtrain: 3, aidluck: 6, aidtrust: 2, aidkeisho: 80, gatsu: 12, miseba: 12, mitate: 12,
    kensho: 12, mimamori: 12,
    genkai: 6, // 🔓上限アップブースト(r1115-103/105)。r1115-129 社長: 6 のまま
  });
  const L = [];
  // unit・max と表 PT の値段から v と cost を作る(v を渡した物はそのまま。cost は 値段 × 目盛り)
  const add = (o) => {
    const v = Array.isArray(o.v) ? o.v.slice() : Array.from({ length: o.max }, (_, i) => r3((o.base || 0) + o.unit * (i + 1)));
    const pt = PT[o.id]; if (!Number.isFinite(pt) || pt <= 0) throw new Error(`アシストのコストの表 PT に ${o.id} が無い`);
    const cost = Array.from({ length: v.length }, (_, i) => pt * (i + 1));
    const w = W[o.id]; const wd = w ? { k: w[0], text: w[1], ...(w[2] ? { cu: w[2] } : {}), ...(w[3] ? { text5: w[3] } : {}) } : {};
    L.push(fz({ from: 'core', ref: true, ...o, pt, ...wd, max: v.length, v: Object.freeze(v), cost: Object.freeze(cost) }));
  };
  const T = (s) => `いっしょにトレーニングすると、${s}`;

  // ---- トレーニング(いっしょ型) ----
  add({ id: 'sokoji', icon: '🔥', name: 'トレ効果アップ', type: 'with', scene: 'train', unit: 1, max: 10, u: '%', v2: [5, 10, 15, 20, 25], text: T('伸びが{v}%上がる') });
  add({ id: 'kizuna', icon: '💞', name: '忠誠度効果アップ', type: 'with', scene: 'train', unit: 1, max: 20, u: '%', v2: [4, 8, 12, 16, 20], text: T('忠誠度が高いほど伸びが上がる(忠誠100で +{v}%)') });
  add({ id: 'hirameki', icon: '✨', name: '大成功率アップ', type: 'with', scene: 'train', unit: 1, max: 10, u: '点', v2: [2, 4, 6, 8, 10], text: T('大成功しやすくなる(+{v}点)') });
  add({ id: 'ochitsuki', icon: '🧘', name: '失敗率ダウン', type: 'with', scene: 'train', unit: 5, max: 10, u: '%', v2: [10, 20, 30, 40, 50], text: T('失敗しにくくなる(失敗の率 −{v}%)') });
  add({ id: 'itawari', icon: '🩹', name: '体力消費ダウン', type: 'with', scene: 'train', unit: 1, max: 25, u: '%', v2: [5, 10, 15, 20, 25], text: T('減る体力が{v}%少なくなる') });
  add({ id: 'ninzu', icon: '👥', name: 'トレ人数効果アップ', type: 'with', scene: 'train', unit: 1, max: 15, u: '%', text: 'このモンスターのいるトレーニングに3体以上集まると、伸びがさらに{v}%上がる' });
  add({ id: 'trainlv', icon: '📶', name: 'トレレベルアップ', type: 'with', scene: 'train', unit: 1, max: 2, u: '', text: 'このモンスターが来たトレーニングは、トレーニングLvが +{v} として伸びる(Lv5まで)' });
  add({ id: 'gyakkyo', icon: '🌧', name: '逆境トレレベルアップ', type: 'with', scene: 'train', unit: 1, max: 1, u: '', text: '成長のピークの外でこのモンスターが来たトレーニングは、トレーニングLvが +{v} として伸びる(Lv5まで)' });
  add({ id: 'hagemi', icon: '🏅', name: 'トレ効果アップ・励', type: 'with', scene: 'train', unit: 1, max: 25, u: '%', text: T('賞金の合計が多いほど伸びが上がる(18,000G で +{v}%)') });
  [['haru', '🌸', '春', '3〜5月'], ['natsu', '☀', '夏', '6〜8月'], ['aki', '🍁', '秋', '9〜11月'], ['fuyu', '⛄', '冬', '12〜2月']].forEach(([id, icon, n, m]) =>
    add({ id, icon, name: `トレ効果アップ・${n}`, type: 'with', scene: 'train', unit: 2, max: 10, u: '%', text: T(`${m}のあいだ伸びが{v}%上がる`) }));
  add({ id: 'ninkigreat', icon: '📣', name: '人気度効果大成功アップ', type: 'with', scene: 'train', unit: 1, max: 14, u: '点', text: T('人気が高いほど大成功しやすくなる(人気100で +{v}点)') });
  add({ id: 'challenge', icon: '🎖', name: 'チャレンジ・幸運', type: 'with', scene: 'train', unit: 0.5, max: 3, u: '点', text: T('取った称号1つにつき大成功しやすくなる(+{v}点ずつ)') });
  add({ id: 'tsuika', icon: '➕', name: '追加トレボーナス', type: 'with', scene: 'train', unit: 2, max: 10, u: '%', text: T('{v}%で、あとからどれか1つの能力がさらに +5〜99') });
  add({ id: 'kaifuku', icon: '💧', name: 'トレ後回復効果アップ', type: 'with', scene: 'train', unit: 1, max: 10, u: '', text: T('トレーニングのあと体力が{v}回復する') });
  add({ id: 'atooshi', icon: '🎯', name: '得意の後押し', ref: false, type: 'with', scene: 'train', unit: 2, max: 15, u: '%', v2: [6, 12, 18, 24, 30], text: 'このモンスターの一番高い能力のトレーニングに来ると、伸びが{v}%上がる' });
  add({ id: 'miharu', icon: '👀', name: '見張り役', ref: false, type: 'with', scene: 'train', unit: 5, max: 10, /* 上限 CAP 50% に目盛りを合わせる(r1115-207 L11。保存の n>10 は nOf で 10 に読み替え・効き目は前から50%で同じ) */ u: '%', v2: [10, 20, 30, 40, 50], text: T('サボりにくくなる(サボりの率 −{v}%)') });
  add({ id: 'kibarashi', icon: '🎈', name: '気晴らし', ref: false, type: 'with', scene: 'train', unit: 5, max: 10, u: '%', v2: [10, 20, 30, 40, 50], text: T('たまるストレスが{v}%少なくなる') });

  // ---- 能力ごと(いっしょ型・その能力のトレーニングに来たときだけ) ----
  STAT.forEach(([k, n]) => add({ id: `kun${k}`, icon: STAT_ICON[k], name: `${n}アップ`, type: 'with', scene: 'stat', unit: 2, max: 15, u: '%', stat: k, v2: [6, 12, 18, 24, 30],
    text: `このモンスターが「${n}」のトレーニングにいっしょに来ると、伸びが{v}%上がる` }));

  // ---- 編成・親密度 ----
  add({ id: 'kaketsuke', icon: '📯', name: '得意率アップ', type: 'self', scene: 'team', unit: 0.5, max: 20, u: '点', v2: [2, 4, 6, 8, 10], text: 'このモンスターが得意なトレーニングに来やすくなる(得意率 +{v}点・45%まで)' }); // 1目盛り +0.5点・最大 +10点・45%まで(2026-11-20 社長 r1119-054。前は +1点・90%まで。目盛りの数と値段はそのまま)
  add({ id: 'shutsugen', icon: '🚪', name: 'トレーニング出現率アップ', type: 'self', scene: 'team', unit: 1, max: 15, u: '点', text: 'このモンスターがトレーニングに来ない率が{v}点下がる(はじめは15%)' });
  add({ id: 'shuugou', icon: '🧲', name: '集合率アップ', type: 'stay', scene: 'team', unit: 2, max: 15, u: '%', text: '編成にいるだけで、ほかのモンスターが一番集まっているトレーニングへ移る確率 +{v}%' });
  add({ id: 'shitashi', icon: '🌱', name: '初期親密度アップ', type: 'self', scene: 'team', unit: 1, max: 25, u: '', v2: [5, 10, 15, 20, 25], text: 'このモンスターの初めの親密度が +{v}' });
  add({ id: 'tagpow', icon: '⚡', name: '応援効果アップ', type: 'with', scene: 'team', unit: 1, max: 15, u: '%', v2: [3, 6, 9, 12, 15], text: 'このモンスターが友情タッグになったとき、タッグの強さが +{v}%' });
  add({ id: 'hitonatsu', icon: '🤝', name: '人懐っこさ', ref: false, type: 'stay', scene: 'team', base: 1, unit: 0.05, max: 10, u: '倍', v2: [1.1, 1.2, 1.3, 1.4, 1.5],
    start: Object.freeze(Array.from({ length: 10 }, (_, i) => Math.round(1.5 * (i + 1)))), text: '編成にいるだけで、みんなの親密度の上がりが{v}倍(このモンスターの初めの親密度も +{start})' });
  add({ id: 'nakayoshi', icon: '🫶', name: '仲良し特訓', ref: false, type: 'with', scene: 'team', unit: 1, max: 5, u: '', v2: [1, 2, 3, 4, 5], text: T('親密度の上がりが +{v}') });
  add({ id: 'shitsuke', icon: '📏', name: 'しつけ上手', ref: false, type: 'stay', scene: 'team', unit: 1, max: 25, u: '%', v2: [5, 10, 15, 20, 25], text: '編成にいるだけで、褒める・叱るで上がる忠誠度が{v}%増える' });

  // ---- はじめ ----
  add({ id: 'shoki', icon: '🌅', name: '初期ステータスアップ', type: 'stay', scene: 'start', unit: 5, max: 10, u: '', text: '編成にいるだけで、育てるモンスターの6つの能力が初めから +{v}' });
  // 🔓上限アップブースト(2026-11-15 社長・r1115-103/105): 編成の子が上げる能力の上限の割合(はじめ 20%)に足す。いるだけ型(編成でいちばん高い1つ)
  add({ id: 'genkai', icon: '🔓', name: '上限アップブースト', ref: false, type: 'stay', scene: 'start', unit: 1, max: 10, u: '%', text: '編成にいるだけで、編成のモンスターが上げる能力の上限の割合が +{v}%(はじめは20%)' });
  add({ id: 'ticket0', icon: '🎟', name: '修行チケットボーナス', type: 'stay', scene: 'start', unit: 1, max: 1, u: '枚', text: '編成にいるだけで、育成のはじめに修行チケットが +{v}枚' });
  add({ id: 'tairyoku', icon: '🔋', name: '体力自慢', ref: false, type: 'stay', scene: 'start', unit: 2, max: 10, u: '', v2: [4, 8, 12, 16, 20], text: '編成にいるだけで、育てるモンスターの体力の上限が初めから +{v}' });

  // ---- 体力・ようす ----
  add({ id: 'kuishinbo', icon: '🍙', name: '大会後ご褒美アップ', type: 'stay', scene: 'care', unit: 1, max: 25, u: '%', v2: [5, 10, 15, 20, 25], text: '編成にいるだけで、大会のあとのごはんの効き目が{v}%増える' });
  add({ id: 'trchance', icon: '🎲', name: 'トレーニングチャンス', type: 'stay', scene: 'care', unit: 5, max: 10, u: '%', text: '編成にいるだけで、遊んだとき{v}%で「ひらめき」(次のトレーニングが大成功しやすい)になる' });
  add({ id: 'shchance', icon: '🔮', name: '修行チャンス', type: 'stay', scene: 'care', unit: 5, max: 10, u: '%', text: '編成にいるだけで、遊んだとき{v}%で「修行の気合い」(次の修行の伸び +20%)になる' });
  add({ id: 'gussuri', icon: '💤', name: 'ぐっすり', ref: false, type: 'stay', scene: 'care', unit: 1, max: 25, u: '%', v2: [5, 10, 15, 20, 25], text: '編成にいるだけで、休んだときの体力の回復が{v}%増える' });
  add({ id: 'asobi', icon: '🪁', name: '遊び上手', ref: false, type: 'stay', scene: 'care', unit: 2, max: 25, u: '%', v2: [10, 20, 30, 40, 50], text: '編成にいるだけで、遊んだときの体力の回復と甘え度の上がりが{v}%増える' });
  add({ id: 'tsukisoi', icon: '🏥', name: '通院の付き添い', ref: false, type: 'stay', scene: 'care', unit: 2, max: 15, u: '点', v2: [6, 12, 18, 24, 30], text: '編成にいるだけで、通院で治りやすくなる(+{v}点)' });
  add({ id: 'genki', icon: '🍀', name: '元気のお守り', ref: false, type: 'stay', scene: 'care', unit: 2, max: 25, u: '%', v2: [10, 20, 30, 40, 50], text: '編成にいるだけで、けが・病気・家出をしにくくなる(なる率 −{v}%)' });

  // ---- 修行 ----
  // 2026-11-15 r1115-176 社長: 能力の上がりは最大 +25% → +10%(目盛りの数・値段はそのまま。1目盛り 1% → 0.4%)。熟練の上がりは今までどおり(mv・1目盛り 1%)
  add({ id: 'shugyo', icon: '⚔', name: '修行効果アップ', type: 'stay', scene: 'shugyo', unit: 0.4, max: 25, u: '%', v2: [2, 4, 6, 8, 10], mv: Array.from({ length: 25 }, (_, i) => i + 1), text: '編成にいるだけで、修行で上がる能力が合計のあと{v}%増える' });
  // ↑ 修行の上がり =(行き先の基礎の数値 + 編成の子の得意な能力の分)×(1 + 修行効果アップ%)。最後にかける倍率(窓口 2026-11-14)
  // r1115-176 社長: 最大 +10 → +4(1目盛り 1 → 0.4)
  add({ id: 'shugyotoku', icon: '🗡', name: '修行特別効果アップ', type: 'stay', scene: 'shugyo', unit: 0.4, max: 10, u: '', text: '編成にいるだけで、修行で上がる能力がそれぞれ +{v}(修行効果アップの前に足す)' });
  add({ id: 'waza', icon: '📖', name: '技習得率アップ', type: 'stay', scene: 'shugyo', unit: 1, max: 10, u: '%', text: '編成にいるだけで、修行で技を覚える率が +{v}%' });
  add({ id: 'chokyo', icon: '🌋', name: '超修行アップ', type: 'stay', scene: 'shugyo', unit: 1, max: 1, u: '回', text: '編成にいるだけで、超修行できる回数が +{v}回' });
  // r1115-176 社長: 最大 +2% → +1%(1目盛り 0.5% → 0.25%)
  add({ id: 'wazakazu', icon: '📚', name: '技習得効果アップ', type: 'stay', scene: 'shugyo', unit: 0.25, max: 4, u: '%', text: '編成にいるだけで、覚えた技1つにつき修行の伸びが +{v}%' });
  add({ id: 'shugyohp', icon: '🍃', name: '修行の体力消費ダウン', type: 'stay', scene: 'shugyo', unit: 1, max: 15, u: '%', text: '編成にいるだけで、修行で減る体力が{v}%少なくなる' });
  add({ id: 'aptq', icon: '🧭', name: '適性アップ', type: 'stay', scene: 'shugyo', unit: 1, max: 10, u: '%', text: '編成にいるだけで、修行で間合いの適性が上がる率が +{v}%(はじめは10%)' });

  // ---- 大会 ----
  add({ id: 'shokin', icon: '💰', name: '大会賞金効果アップ', type: 'stay', scene: 'cup', unit: 1, max: 25, u: '%', v2: [5, 10, 15, 20, 25], text: '編成にいるだけで、大会の賞金が{v}%増える' });
  add({ id: 'ikioi', icon: '💹', name: '賞金の勢い', type: 'stay', scene: 'cup', unit: 1, max: 10, u: '点', text: '編成にいるだけで、賞金の合計が多いほどトレーニングで大成功しやすくなる(18,000G で +{v}点)' });
  add({ id: 'ninki', icon: '🌟', name: '人気度効果アップ', type: 'stay', scene: 'cup', unit: 2, max: 25, u: '%', v2: [10, 20, 30, 40, 50], text: '編成にいるだけで、人気の上がりが{v}%増える' });
  add({ id: 'kokoroe', icon: '📜', name: '勝負の心得', ref: false, type: 'stay', scene: 'cup', unit: 1, max: 25, u: '%', v2: [5, 10, 15, 20, 25], text: '編成にいるだけで、大会で勝ったときの能力ポイントが{v}%増える' });
  add({ id: 'ticket', icon: '🎫', name: 'チケット運', ref: false, type: 'stay', scene: 'cup', unit: 5, max: 10, u: '%', v2: [10, 20, 30, 40, 50], text: '編成にいるだけで、賞金ランクが1段上がるたびに{v}%で修行チケットがもう1枚もらえる' });
  add({ id: 'rivaldamashii', icon: '🏁', name: 'ライバル魂', ref: false, type: 'stay', scene: 'cup', unit: 5, max: 10, u: '%', v2: [10, 20, 30, 40, 50], text: '編成にいるだけで、ライバルに勝ったときのごほうび(全能力)が{v}%増える' });

  // ---- 出来事・イッサ博士 ----
  add({ id: 'event', icon: '🎉', name: 'イベント効果アップ', type: 'stay', scene: 'event', unit: 3, max: 10, u: '%', text: '編成にいるだけで、出来事で上がる能力が{v}%増える' });
  add({ id: 'peak', icon: '📈', name: 'ピークターンアップ', type: 'stay', scene: 'event', unit: 1, max: 2, u: 'ターン', text: '編成にいるだけで、成長のピークが終わったあとも{v}ターン、ピークの伸びが続く' });
  add({ id: 'yobimizu', icon: '💬', name: '出来事の呼び水', ref: false, type: 'stay', scene: 'event', unit: 1, max: 15, u: '点', v2: [3, 6, 9, 12, 15], text: '編成にいるだけで、編成のモンスターとの出来事が起きやすくなる(+{v}点)' });
  add({ id: 'mejirushi', icon: '🧪', name: '博士の目印', ref: false, type: 'stay', scene: 'event', unit: 0.5, max: 5, u: '点', v2: [0.5, 1, 1.5, 2, 2.5], text: '編成にいるだけで、イッサ博士が来やすくなる(1ターン +{v}点)' });
  add({ id: 'joshu', icon: '🔬', name: '博士の助手', ref: false, type: 'stay', scene: 'event', unit: 1, max: 10, u: '点', v2: [2, 4, 6, 8, 10], text: '編成にいるだけで、イッサ博士の実験が成功しやすくなる(+{v}点)' });

  // ---- 助手(参考の「ブリーダー」を助手に当てた) ----
  add({ id: 'aidcome', icon: '🙋', name: '助手の出現率アップ', type: 'stay', scene: 'aid', unit: 1, max: 20, u: '点', text: '編成にいるだけで、助手がトレーニングに来る率が +{v}点(はじめは60%)' });
  add({ id: 'aidtrain', icon: '🏋', name: '助手・鍛錬', type: 'stay', scene: 'aid', unit: 1, max: 25, u: '%', text: '編成にいるだけで、助手が来たトレーニングの伸びが{v}%上がる' });
  add({ id: 'aidluck', icon: '🌈', name: '助手・幸運', type: 'stay', scene: 'aid', unit: 1, max: 10, u: '点', text: '編成にいるだけで、助手が来たトレーニングが大成功しやすくなる(+{v}点)' });
  add({ id: 'aidtrust', icon: '🤲', name: '助手・信頼', type: 'stay', scene: 'aid', unit: 2, max: 25, u: '%', text: '編成にいるだけで、助手が来たトレーニングで忠誠度の効き目が{v}%増える' });
  add({ id: 'aidkeisho', icon: '🔗', name: '助手・継承', type: 'stay', scene: 'aid', unit: 1, max: 1, u: '', text: '助手が来たトレーニングに、このモンスターが来ていなくても、いっしょのときに能力の伸びを上げる効果が効く(何体いても足し合わせ)' });

  // ---- お話のひらめき(試合型・社長 2026-11-12「試合の中で効く形」)。いい結末で見終えると引退のときの候補に並ぶ ----
  //   目盛り5つ(第2版の段と同じ数字)。buff は対戦の芯 ASSISTANT_MASMON_BATTLE.simulate の buffs.A に入る形(#5722)
  const hint = (o) => add({ ...o, type: 'battle', scene: 'battle', ref: false, from: 'hint', v2: o.v });
  hint({ id: 'gatsu', icon: '💪', name: '試合の初めのガッツ', aid: 'atsu', u: '', v: [2, 4, 6, 8, 10],
    buff: [{ guts: 2 }, { guts: 4 }, { guts: 6 }, { guts: 8 }, { guts: 10 }], text: '編成にいるだけで、大会の試合の初めのガッツが +{v}' });
  hint({ id: 'miseba', icon: '🎤', name: '見せ場', aid: 'momosuke', u: '%', v: [2, 4, 6, 8, 10],
    buff: [{ crit: 0.02 }, { crit: 0.04 }, { crit: 0.06 }, { crit: 0.08 }, { crit: 0.1 }], text: '編成にいるだけで、大会の試合で会心が出やすくなる(+{v}%)' });
  hint({ id: 'mitate', icon: '🔍', name: '見立て', aid: 'kyuko', u: '%', v: [2, 4, 6, 8, 10],
    buff: [{ eva: 0.02 }, { eva: 0.04 }, { eva: 0.06 }, { eva: 0.08 }, { eva: 0.1 }], text: '編成にいるだけで、大会の試合で相手の攻撃をよけやすくなる(相手の命中 −{v}%)' });
  hint({ id: 'kensho', icon: '📐', name: '検証', aid: 'sorashido', u: '%', v: [10, 20, 30, 40, 50],
    buff: [{ missCut: 0.1 }, { missCut: 0.2 }, { missCut: 0.3 }, { missCut: 0.4 }, { missCut: 0.5 }], text: '編成にいるだけで、大会の試合で技が外れにくくなる(外れる率 −{v}%)' });
  hint({ id: 'mimamori', icon: '🌙', name: '見守り', aid: 'erubin', u: '%', v: [4, 8, 12, 16, 20],
    buff: [{ hit1: 0.04 }, { hit1: 0.08 }, { hit1: 0.12 }, { hit1: 0.16 }, { hit1: 0.2, noSulk: true }],
    text: '編成にいるだけで、大会の試合の最初の攻撃が当たりやすくなる(+{v}%)',
    text5: '編成にいるだけで、大会の試合の最初の攻撃が当たりやすくなり(+{v}%)、言うことを聞かない番も出ない' });

  const LIST = Object.freeze(L);
  const BY_ID = Object.freeze(Object.fromEntries(LIST.map(a => [a.id, a])));
  const TYPE_NAME = Object.freeze({ with: 'いっしょ', self: '自分', stay: 'いるだけ', battle: '試合' });
  const VERSION = 3;
  const LV_MAX = Math.max(...LIST.map(a => a.max)); // 目盛りのいちばん多い数(保存の読み込みの上限)
  const MAX_KINDS = 8;          // 1体に8種類まで(社長 2026-11-14)
  const POINTS_DIV = 100; // ポイント = 切り捨て(総合力 ÷ 100)・最低・上限なし(芯の assistPointsOf・社長 2026-11-19。それまでは ÷50・20〜400)
  // 「おまかせ」: この順に5目盛りずつ配る。ひらめきの候補があれば先頭
  const AUTO_ORDER = Object.freeze(['sokoji', 'kizuna', 'hirameki', 'kaketsuke', 'shugyo', 'hitonatsu', 'atooshi', 'ninzu']);
  const AUTO_STEP = 5;

  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const nOf = (id, n) => { const a = BY_ID[id]; return a ? Math.min(a.max, Math.max(1, Math.round(num(n, 1)))) : 0; };

  // 保存の読み替え(CLAUDE.md ⑦): { id, n } があれば目盛り n。n が無い古い子(第2版の段 lv 1〜5)は「その段の効き目に届く最小の目盛り」
  //   第2版に無い id は lv をそのまま目盛りにする。どれも目盛りの数で頭打ち
  const fromSaved = (p) => {
    const a = p && typeof p === 'object' ? BY_ID[p.id] : null; if (!a) return 0;
    if (Number.isFinite(Number(p.n)) && p.n !== null && p.n !== '') return nOf(a.id, p.n);
    const lv = Math.min(5, Math.max(1, Math.round(num(p.lv, 1))));
    if (!a.v2) return nOf(a.id, lv);
    const want = a.v2[lv - 1] - 1e-9; const i = a.v.findIndex(x => x >= want);
    return i < 0 ? a.max : i + 1;
  };
  // 書くときの形: 古い版のアプリでも読めるように、いちばん近い段 lv(第2版の段で、効き目を超えない最大)も残す
  const toSaved = (id, n) => {
    const a = BY_ID[id]; if (!a) return null; const k = nOf(id, n); const val = a.v[k - 1];
    let lv = 1; if (a.v2) a.v2.forEach((x, i) => { if (x <= val + 1e-9) lv = i + 1; }); else lv = Math.min(5, k);
    return { id, lv, n: k };
  };

  const fmt = (x) => String(Math.round(x * 100) / 100);
  // 説明の1行(目盛りつき)。例: describe('sokoji', 12) → 'いっしょにトレーニングすると、伸びが12%上がる'
  // ★アシスト効果の合計の上限(2026-11-15 社長 r1115-104「上限とか重複不可とか作らないと大変なことになる」)。上限の数字はこの表1か所だけ。
  //   効果id → { v: 編成の合計の上限(その効果の単位。% か 点), group?: 同じ上限を分け合う組の名前 }。表に無い効果は上限なし(今までどおり)。
  //   計算の芯(monhero-success.js)はこの表を読んで上限をかけ、説明の文(describe)とヘルプの表もこの表から上限を書く。効果を足すときはここに1行
  const CAP = Object.freeze({
    sokoji: { v: 100, group: 'train' }, hagemi: { v: 100, group: 'train' }, haru: { v: 100, group: 'train' }, natsu: { v: 100, group: 'train' }, aki: { v: 100, group: 'train' }, fuyu: { v: 100, group: 'train' },
    atooshi: { v: 120 }, kunpow: { v: 120 }, kunwise: { v: 120 }, kunhit: { v: 120 }, kuneva: { v: 120 }, kuntough: { v: 120 }, kunlife: { v: 120 },
    kizuna: { v: 100 }, kaifuku: { v: 20 }, ochitsuki: { v: 50 }, miharu: { v: 50 }, kibarashi: { v: 50 }, itawari: { v: 40 },
    // sum: true … いるだけ型・試合型・追加トレボーナスで、編成のいちばん高い1体ではなく全員の分を足し合わせる(2026-11-15 社長 r1115-107)。v があればその上限
    shuugou: { v: 40, sum: true }, tsuika: { v: 50, sum: true },
    // one: true … 編成でいちばん高い1つだけ効く(2026-11-15 r1115-107「いまのまま」・クラフト33 の「アシスト重複」の印がこれを読む)
    asobi: { one: true },
    genkai: { one: true }, // 🔓上限アップブースト(r1115-103)
    genki: { one: true },
    gussuri: { one: true },
    hitonatsu: { one: true },
    kuishinbo: { one: true },
    shchance: { one: true },
    shitsuke: { one: true },
    shoki: { one: true },
    tairyoku: { one: true },
    ticket: { one: true },
    ticket0: { one: true },
    trchance: { one: true },
    tsukisoi: { one: true },
    trainlv: { one: true },
    gyakkyo: { one: true },
    aidcome: { sum: true },
    aidkeisho: { sum: true },
    aidluck: { sum: true },
    aidtrain: { sum: true },
    aidtrust: { sum: true },
    aptq: { sum: true },
    chokyo: { sum: true },
    event: { sum: true },
    ikioi: { sum: true },
    joshu: { sum: true },
    kokoroe: { sum: true },
    mejirushi: { sum: true },
    ninki: { sum: true },
    peak: { sum: true },
    rivaldamashii: { one: true }, // 編成で1体ぶんだけ(2026-11-20 社長 r1119-042。r1115-107 の「足し合わせ・上限なし」を上書き。6体で +300% になり強すぎた)
    shokin: { sum: true },
    shugyo: { sum: true },
    shugyohp: { sum: true },
    shugyotoku: { sum: true },
    waza: { sum: true },
    wazakazu: { sum: true },
    yobimizu: { sum: true },
    gatsu: { sum: true },
    kensho: { sum: true },
    mimamori: { sum: true },
    miseba: { sum: true },
    mitate: { sum: true },
  });
  const CAP_GROUP_NAME = Object.freeze({ train: 'トレ効果アップ・励・春夏秋冬の5つを合わせて' });
  // 説明の文の後ろに付ける上限の一言(表に無ければ '')
  const capNote = (id) => { const c = CAP[id]; if (!c) return ''; if (SHOW_MUL[id]) return '(何体ぶんでも足し合わせ)'; if (!Number.isFinite(c.v)) return c.sum ? '(編成の何体ぶんでも足し合わせ)' : ''; const a = BY_ID[id]; const u = a && a.u === '%' ? '%' : ''; return `(${c.group && CAP_GROUP_NAME[c.group] ? `${CAP_GROUP_NAME[c.group]}、` : ''}編成の合計 ${c.v}${u}まで)`; };
  // 画面に書く数 = 本当に効く数。体力の2つは、効き目を ×0.28 にして1体ずつ足し、上限で止めない(芯の HP3_MUL・hp3Kf。目盛りの値 v は保存・値段の元なので変えない)。
  //   前は v のまま「体力 +10」「減る体力 −25%」と書いていて、実際の約3倍だった(2026-12-22)
  const SHOW_MUL = Object.freeze({ itawari: 0.28, kaifuku: 0.28 });
  const showOf = (id, x) => (SHOW_MUL[id] ? x * SHOW_MUL[id] : x);
  const describe = (id, n) => {
    const a = BY_ID[id]; if (!a) return '';
    const i = nOf(id, n) - 1;
    const vt = a.k === 'cnt' && a.cu === 'Lv' ? `+${fmt(a.v[i])}` : a.k === 'rate' || a.k === 'hard' ? `+${fmt(a.v[i])}%` : a.k === 'rateDown' ? `−${fmt(a.v[i])}%` : (a.k ? valueText(id, i + 1) : fmt(a.v[i])); // 文の中は「トレーニングLv +1」「◯◯の確率 +5%」
    return ((i === a.max - 1 && a.text5) || a.text).replace('{v}', vt).replace('{start}', a.start ? String(a.start[i]) : '').replace('{mv}', a.mv ? fmt(a.mv[i]) : '') + capNote(id);
  };
  // 型ごとの数字の書き方(W の k)。掛け算も % で書く(社長 2026-11-14)
  const valueText = (id, n) => {
    const a = BY_ID[id]; if (!a) return ''; const x = showOf(id, a.v[nOf(id, n) - 1]);
    switch (a.k) {
      case 'grow': return `+${fmt(x)}%`;
      case 'rate': return `確率+${fmt(x)}%`; // 右上の値・取るものの行でも確率と分かるように(説明の文の中は「◯◯の確率 +5%」)
      case 'rateDown': return `確率−${fmt(x)}%`;
      case 'mul': return `+${fmt(a.u === '倍' ? (x - 1) * 100 : x)}%`;
      case 'cut': return `−${fmt(x)}%`;
      case 'hard': return `しにくさ+${fmt(x)}%`; // 確率を割合で減らす(足し算の「確率+5%」と見分ける)
      case 'val': return `+${fmt(x)}`;
      case 'cnt': return a.cu === 'Lv' ? `Lv+${fmt(x)}` : `+${fmt(x)}${a.cu || ''}`;
      case 'on': return 'あり';
      default: return a.u === '倍' ? `×${fmt(x)}` : `+${fmt(x)}${a.u || ''}`;
    }
  };
  const label = (id, n) => { const a = BY_ID[id]; return a ? `${a.icon} ${a.name} ${valueText(id, n)}` : ''; };
  const costOf = (id, n) => { const a = BY_ID[id]; return a && n >= 1 ? a.cost[nOf(id, n) - 1] : 0; };
  const valueOf = (id, n) => { const a = BY_ID[id]; return a && n >= 1 ? a.v[nOf(id, n) - 1] : 0; };

  // 候補(引退のとき並べる札)。hints は芯の s.hints(type:'assist' の name がひらめきの名前)
  const candidates = (hints) => {
    const names = new Set((Array.isArray(hints) ? hints : []).filter(h => h && h.type === 'assist').map(h => h.name));
    return LIST.filter(a => a.from === 'core' || names.has(a.name));
  };

  // 取ったものを確かめる: 知らない id を捨て・目盛りは1〜max・8種類まで・値段の合計が pts を超えたら外す。出す形は { id, n }
  const normPicks = (list, pts) => {
    const cap = Math.max(0, num(pts));
    const out = []; const seen = {}; let used = 0;
    for (const p of Array.isArray(list) ? list : []) {
      const id = p && typeof p === 'object' ? p.id : null;
      if (!BY_ID[id] || seen[id] || out.length >= MAX_KINDS) continue;
      const n = fromSaved(p); const c = costOf(id, n);
      if (used + c > cap) continue;
      out.push({ id, n }); seen[id] = true; used += c;
    }
    return { picks: out, used, left: cap - used };
  };

  // おまかせ: AUTO_ORDER(ひらめきの候補を先頭)の順に5目盛りずつ配り、配れなくなったら1目盛りずつ。残りは表の順
  const autoPick = (pts, hints) => {
    const cand = candidates(hints).map(a => a.id);
    const order = [...cand.filter(id => BY_ID[id].from === 'hint'), ...AUTO_ORDER.filter(id => cand.includes(id))];
    cand.forEach(id => { if (!order.includes(id)) order.push(id); });
    const cap = Math.max(0, num(pts));
    const n = {}; let left = cap;
    for (const step of [AUTO_STEP, 1]) for (let changed = true; changed;) {
      changed = false;
      for (const id of order) {
        const a = BY_ID[id]; const now = n[id] || 0; if (now >= a.max) continue;
        if (!now && Object.keys(n).length >= MAX_KINDS) continue;
        const k = Math.min(step, a.max - now); const c = k * a.pt; if (c > left) continue;
        n[id] = now + k; left -= c; changed = true;
      }
    }
    return normPicks(order.filter(id => n[id]).map(id => ({ id, n: n[id] })), cap);
  };

  // 試合で効く分(battle 型)を、対戦の芯の buffs.A の形にまとめる。team = 編成の子の assists の配列の配列
  const BUFF_RANGE = Object.freeze({ guts: [0, 50], hit1: [0, 0.5], crit: [0, 0.5], missCut: [0, 1], eva: [0, 0.5] });
  const battleBuffs = (team, extra) => {
    const top = {};
    for (const list of Array.isArray(team) ? team : []) for (const p of Array.isArray(list) ? list : []) {
      const a = p && BY_ID[p.id]; if (!a || a.type !== 'battle') continue;
      top[a.id] = Math.max(top[a.id] || 0, fromSaved(p));
    }
    const out = {};
    const put = (b) => Object.keys(b || {}).forEach(k => {
      if (k === 'noSulk') { if (b[k] === true) out.noSulk = true; return; }
      const r = BUFF_RANGE[k]; const x = Number(b[k]); if (!r || !Number.isFinite(x)) return;
      const v = Math.min(r[1], Math.max(r[0], (out[k] || 0) + x));
      out[k] = k === 'guts' ? Math.round(v) : Math.round(v * 1000) / 1000;
    });
    Object.keys(top).forEach(id => put(BY_ID[id].buff[top[id] - 1]));
    if (extra && typeof extra === 'object') put(extra);
    return out;
  };

  // いるだけ型の効き目: 編成でいちばん大きい目盛りの効き目(無ければ 0)
  const stayValue = (team, id) => {
    let best = 0;
    for (const list of Array.isArray(team) ? team : []) for (const p of Array.isArray(list) ? list : []) if (p && p.id === id) best = Math.max(best, fromSaved(p));
    return best ? valueOf(id, best) : 0;
  };

  const pointsOf = (power) => Math.max(0, Math.floor(num(power) / POINTS_DIV));

  const api = Object.freeze({ VERSION, PT, LIST, BY_ID, TYPE_NAME, SCENES, LV_MAX, MAX_KINDS, AUTO_ORDER, AUTO_STEP,
    CAP, SHOW_MUL, showOf, capNote, describe, label, valueText, costOf, valueOf, candidates, normPicks, autoPick, pointsOf, battleBuffs, stayValue, fromSaved, toSaved });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MONHERO_SUCCESS_ASSIST = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
