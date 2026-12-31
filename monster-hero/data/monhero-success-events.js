// モンヒロサクセスのランダムイベント(EVENTS.md 第8版の ①③④⑤⑥小さな賭け⑦⑧・約60種)の「起きる仕組み」(2026-11-12 開発部)
// 案: docs/progress/player-raise/EVENTS.md §1〜§9 / 台詞: docs/progress/player-raise/script/random.js(場面のid = この表の id)
//
// ★画面なし・保存の新しいキーなし・印なし。計算の芯(monhero-success.js)が create() の中でこの部品を作り、SUC.events として出す。
//   芯の内部の関数(能力を足す・忠誠を足す など)は芯から渡してもらう(写さない)。
// ★React・window・localStorage・Date・Math.random を使わない。乱数は「育成の id + ターン + すき間」から作る決まった乱数だけ。
//   出た出来事は s.ev.pend に残すので、選ぶ前に閉じても同じ出来事・同じ選択肢がもう一度出る。結果も決まった乱数(引き直せない)。
// ★助手の連続イベント(②)は芯の storyDue / storyStep、イッサ博士(⑥大きな賭け)は芯の issa、編成の子とのトレーニングイベントは芯の trainEvent。
//   ここはそれ以外のすき間の出来事だけ。
//
// 画面からの呼び方(1ターン):
//   r = SUC.events.open(s, 'start')            ターンのはじめ(行動の前)。r.out.ev が null でなければ出す → SUC.events.pick(s, 'a')
//   (行動・叱る/褒める)
//   r = SUC.events.open(s, 'after')            トレーニングの結果のあと(編成の出来事)
//   r = SUC.events.open(s, 'cup', { won, kind })  大会の結果のあと(settle の out.won・out.kind)
//   SUC.events.buffs(s)                         メイン画面の小さな印(ひとときの状態)
//   台詞(台本エンジン MONHERO_SUCCESS_SCRIPT): event(ev.lines, ctx) で出し、選んだら event(out.next)・確率の結果は event(out.scene)。
//   ctx の cheer / cheer2 には ev.cheerName / ev.cheer2Name、train には ev.train の能力名、cup には ev.cup を入れる
//
// 結果の書き方(fx): [項目, 対象, 大きさ] の並び。1つの選択肢で動くのは3項目まで(EVENTS §3)
//   ['st', 対象, トレーニングの回数]  対象 = 能力のキー / main(素質のいちばん高い能力)/ all / rand / cheer(編成の子の1位の能力)/ type(編成の子のタイプの能力)
//   ['loy', n] 忠誠(甘え・恐れに半分ずつ)/ ['ama', n] 甘え度だけ / ['fear', n] 恐れ度だけ / ['pop', n] 人気 / ['popHi', n] 人気60〜のときだけ足す
//   ['hp', n] 体力(上限を100とした目盛り)/ ['str', n] ストレス / ['bond', 'cheer'|'cheer2'|'aid'|'team', n] 親密度
//   ['buff', 状態] / ['fame', n] 賞金(G) / ['pts', n] 能力ポイント / ['mas', n] 熟練 / ['flag', 名前] / ['goal', 目標]
//   確率で分かれるとき: 選択肢に p・ok・ng(ok/ng の台本の場面は scene に書く)
(function (root) {
  'use strict';

  const VERSION = 1;
  const SLOTS = ['start', 'after', 'cup'];
  // 大きさの物差し(EVENTS §3)。能力は「軽いトレーニング1回ぶん」の倍数
  const S = 0.5, M = 1, L = 2;

  // ---- ひとときの状態(EVENTS §3)。同時に2つまで。ようす(サボりグセ・うつ病)は芯の s.yosu で別 ----
  //   効き目の数(EFFECT)から説明の文を作る(r1119-029: 説明と本当の効き目をそろえる。数を変えたら文も一緒に変わる)
  //   text … 札・結果に出す短い説明 / long … 札を押したとき・ヘルプに出す説明 / left … 続くターン(0 = 次の修行まで)
  const EFFECT = Object.freeze({ great: 0.10, sab: 0.10, stress: 0.5, tech: 0.15, iki: 0.20, scold: -2, fav: -0.10, inj: 2, baseBoost: 2, guts: 5, issaUp: 0.05, issaDown: -0.05 });
  const pc = (x) => `${Math.round(Math.abs(x) * 100)}%`;
  const BUFFS = Object.freeze({
    yaruki: { icon: '🔥', name: 'やる気満々', left: 3, good: true, text: `トレーニングの大成功 +${pc(EFFECT.great)}・イッサ博士の実験の成功 +${pc(EFFECT.issaUp)}`, long: `トレーニングで大成功が出る確率が ${pc(EFFECT.great)} 上がります。イッサ博士の実験が成功する確率も ${pc(EFFECT.issaUp)} 上がります。` },
    gokigen: { icon: '🎵', name: 'ご機嫌', left: 3, good: true, text: `トレーニングのストレスの増え −${pc(1 - EFFECT.stress)}`, long: `トレーニングでたまるストレスが、いつもの ${pc(EFFECT.stress)} になります。` },
    neboke: { icon: '💤', name: '寝ぼけ', left: 2, good: false, text: `サボり +${pc(EFFECT.sab)}`, long: `トレーニングでサボる確率が ${pc(EFFECT.sab)} 上がります。` },
    futekusare: { icon: '🌀', name: 'ふてくされ', left: 2, good: false, text: `叱ったときの恐れ度 −${Math.abs(EFFECT.scold)}・イッサ博士の実験の成功 −${pc(EFFECT.issaDown)}`, long: `叱っても、恐れ度の上がりが ${Math.abs(EFFECT.scold)} 少なくなります。イッサ博士の実験が成功する確率も ${pc(EFFECT.issaDown)} 下がります。` },
    hirameki: { icon: '✨', name: 'ひらめき中', left: 0, good: true, text: `次の修行で技を覚える確率 +${pc(EFFECT.tech)}`, long: `次に修行をしたとき、技を覚える確率が ${pc(EFFECT.tech)} 上がります。修行をすると消えます(ターンでは消えません)。` }, // left 0 = 次の修行まで
    iki: { icon: '🤝', name: '息ぴったり', left: 3, good: true, text: `息の合った編成のモンスターがトレーニングに来やすい(+${pc(EFFECT.iki)})`, long: `息の合った編成のモンスターが、トレーニングに来る確率が ${pc(EFFECT.iki)} 上がります。` },
  });
  const BUFF_MAX = 2;

  // ---- 起きる確率(EVENTS §2。数字は試算 tools/success/success-sim.js で合わせた) ----
  // 拾い物とおすそわけ(r1113-037)。kin = 主血統ごとにくれる物(無い血統は、その子の1番の得意の実)/ find = 拾ってくる物の山(決まった乱数で1つ)
  //   どちらも同じ出来事が続けて出すぎないよう、もらってから GIFT_GAP ターンは出さない
  const KIN_GIFT = Object.freeze({ mocchi: 'fruit_life', pixie: 'fruit_wise', plant: 'herb', zan: 'fruit_hit', ark: 'fruit_tough', undine: 'oilyoil', yggdrasil: 'oil', ghost: 'fruit_eva', illumine: 'elixir2', kyubi: 'elixir1' });
  const FIND_POOL = Object.freeze(['oil', 'oil', 'herb', 'herb', 'fruit_life', 'fruit_pow', 'fruit_wise', 'fruit_hit', 'fruit_eva', 'fruit_tough']);
  const GIFT_GAP = 6;
  const RATE = Object.freeze({
    start: 0.16, after: 0.10, gapAdd: 0.03, gapMax: 0.12, recent: -0.08, // すき間ごとの土台・空いたターンごとに足す・前のターンに出たら引く
    cupWin: 0.6, cupLose: 0.6,                                           // 大会のあと(取材・負けたあと)
    unseen: 1.5, seenLow: 0.7,                                           // まだ見ていない ×1.5・何度も見た(3回〜)×0.7
  });
  const GOAL_LINE = Object.freeze({ junior: 260, middle: 420, pro: 600 }); // 「得意をのばす」: 期の終わりに素質のいちばん高い能力がこれ以上
  const GOAL_REWARD = Object.freeze({ star: [['pts', 10], ['pop', 6]], toku: [['st', 'main', L]], naka: [['bond', 'team', 10]] });
  const TYPE_STAT = Object.freeze({ attacker: 'pow', tank: 'tough', supporter: 'wise', healer: 'life', shadow: 'eva' });
  const SEASON_MONTHS = [1, 4, 8, 10, 12];
  const SEASON_KEY = { 1: 'jan', 4: 'apr', 8: 'aug', 10: 'oct', 12: 'dec' };
  const ANNIV_TURN = 13; // 育成の記念日のターン(ジュニア期8月)
  // 12月が選ばれた年に、「年の瀬」(dec1〜3)の代わりに「クリスマス」(xmas1〜3)を出す率(r1207-046 案A)。育成と年ごとに決まった乱数で決める(保存は増やさない)。
  //   ゲームの中の暦で決まる(現実の日付では変わらない)。1年に出る季節の行事の数(SEASON_PER_YEAR)は変えない
  const XMAS_RATE = 0.5;
  // ほかの助手が顔を出す「助手共通」の出来事(3度目のクリスマス・ハロウィン)。だれが来るかは画面が決める(56-monhero-success-main.jsx の msxEvGuests)
  const PARTY_IDS = Object.freeze(['ev.season.xmas3', 'ev.season.oct3']);
  // 決まった月に遊ぶと起きる出来事の月(id は ev.season.<キー><何年目>)
  const PLAY_DAY_KEY = Object.freeze({ 2: 'pfeb', 7: 'pjul', 10: 'poct', 12: 'pdec' });
  // 作り込んだ季節の行事(2026-12-31 社長「季節イベント弱すぎるからとれするより効果高くしたい」「ひとつひとつの作りが弱い」)。画面は 56-monsuc-season-*.jsx
  //   効くのは、育成の印 s.sea が since 以上の育成(これから始める育成)だけ。印の無い途中の育成は、上の表の ch のまま。
  //   st … その選択肢で伸びる能力 / size … できばえごとの大きさ(「トレーニング1回ぶん」の倍数・能力1つあたり)。
  //     トレーニング1回の合計の平均は 1年目32・2年目51・3年目56。どの年も miss ≒ 1倍(損をしない)・good ≒ 1.3倍・great ≒ 2倍(monsuc-season-show-check.js が見張る)
  //   mem … 記念の品(育成が終わるまで効く・MEMENTO)。できばえを渡さない呼び方(おまかせ育成・試算)は good
  //   版 … 1 = 12月(1年目) / 2 = 10月(1年目) / 3 = 10月(2年目) / 4 = 10月(3年目) / 5 = 12月(2年目) / 6 = 12月(3年目) / 7 = 4月(1年目)
  //   free … 月の初めに起き、ターンを使わない行事(1月・4月・8月)。伸びは miss ≒ 0.5倍・good ≒ 0.7倍・great ≒ 1.1倍
  const SEA_V = 12;
  const GRADES = Object.freeze(['miss', 'good', 'great']);
  // 記念の品の効き目は、行事の月ごとに1種類(great … トレーニングの大成功の確率 / tech … 修行で技を覚える確率 / guts … 大会の試合を始める時のガッツ / safe … トレーニングの失敗の確率を下げる)。その育成の間だけ
  const MEMENTO = Object.freeze({ xmas1: Object.freeze({ name: '雪のオーナメント', great: 0.03 }), hw1: Object.freeze({ name: 'かぼちゃの小さなランタン', tech: 0.04 }), hw2: Object.freeze({ name: 'おばけの人形', tech: 0.03 }), hw3: Object.freeze({ name: '金の包みのあめ', tech: 0.03 }), xmas2: Object.freeze({ name: '雪のもみの木', great: 0.02 }), xmas3: Object.freeze({ name: '贈り物のそり', great: 0.02 }), hana1: Object.freeze({ name: '一輪の桜', guts: 2 }), hana2: Object.freeze({ name: '花見だんごの飾り', guts: 2 }), hana3: Object.freeze({ name: '夜桜の木', guts: 2 }), natsu1: Object.freeze({ name: 'はねる金魚', safe: 0.03 }), natsu2: Object.freeze({ name: '赤い祭りちょうちん', safe: 0.03 }), natsu3: Object.freeze({ name: '花火と太鼓やぐら', safe: 0.03 }) });
  const SHOW = Object.freeze({
    'ev.season.pdec1': Object.freeze({ since: 1, show: 'xmas', year: 1, lines: 'ev.season.pdec1.x', mem: 'xmas1', size: Object.freeze({ miss: 1.1, good: 1.4, great: 2.2 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.pdec2': Object.freeze({ since: 5, show: 'xm2', year: 2, lines: 'ev.season.pdec2.x', mem: 'xmas2', size: Object.freeze({ miss: 1.95, good: 2.5, great: 3.85 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.pdec3': Object.freeze({ since: 6, show: 'xm3', year: 3, lines: 'ev.season.pdec3.x', mem: 'xmas3', size: Object.freeze({ miss: 2.8, good: 3.65, great: 5.7 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.apr1': Object.freeze({ since: 7, show: 'hn1', year: 1, free: true, lines: 'ev.season.apr1.x', mem: 'hana1', size: Object.freeze({ miss: 0.7, good: 0.95, great: 1.5 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.apr2': Object.freeze({ since: 8, show: 'hn2', year: 2, free: true, lines: 'ev.season.apr2.x', mem: 'hana2', size: Object.freeze({ miss: 0.85, good: 1.2, great: 1.9 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.apr3': Object.freeze({ since: 9, show: 'hn3', year: 3, free: true, lines: 'ev.season.apr3.x', mem: 'hana3', size: Object.freeze({ miss: 1.05, good: 1.5, great: 2.35 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.aug1': Object.freeze({ since: 10, show: 'nt1', year: 1, free: true, lines: 'ev.season.aug1.x', mem: 'natsu1', size: Object.freeze({ miss: 0.62, good: 0.88, great: 1.36 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.aug2': Object.freeze({ since: 11, show: 'nt2', year: 2, free: true, lines: 'ev.season.aug2.x', mem: 'natsu2', size: Object.freeze({ miss: 0.9, good: 1.27, great: 2.0 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.aug3': Object.freeze({ since: 12, show: 'nt3', year: 3, free: true, lines: 'ev.season.aug3.x', mem: 'natsu3', size: Object.freeze({ miss: 1.2, good: 1.7, great: 2.65 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.poct1': Object.freeze({ since: 2, show: 'hw1', year: 1, lines: 'ev.season.poct1.x', mem: 'hw1', size: Object.freeze({ miss: 1.1, good: 1.4, great: 2.2 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.poct2': Object.freeze({ since: 3, show: 'hw2', year: 2, lines: 'ev.season.poct2.x', mem: 'hw2', size: Object.freeze({ miss: 1.85, good: 2.35, great: 3.65 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
    'ev.season.poct3': Object.freeze({ since: 4, show: 'hw3', year: 3, lines: 'ev.season.poct3.x', mem: 'hw3', size: Object.freeze({ miss: 2.8, good: 3.65, great: 5.7 }),
      st: Object.freeze({ a: Object.freeze(['pow', 'tough']), b: Object.freeze(['hit', 'eva']), c: Object.freeze(['life', 'wise']) }) }),
  });
  const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const showCh = (x) => Object.fromEntries(Object.entries(x.st).map(([c, ks]) => [c, { fx: ks.map((k) => ['st', k, x.size.good]), by: Object.fromEntries(GRADES.map((g) => [g, ks.map((k) => ['st', k, x.size[g]])])) }]));
  const SEASON_PER_YEAR = 2; // 1年に2つ(EVENTS §0・§5 の「約15回」に収めるため。§5 の表の3つより1つ少ない)。どの2つかは育成ごとに決まった乱数で選ぶ(くり返し遊んでも同じにならない)

  // ---- 出来事の表 ----
  //   kind  … daily / team / self / goal / season / small / body / cup(id の2つ目と同じ)
  //   slot  … start / after / cup / fixed(決まって起きる・すき間の確率に数えない)
  //   when  … (s, x) => 出せるか(x = 芯の部品と、その場で選んだ編成の子)
  //   w     … 重み(数か (s, x) => 数)
  //   ch    … 選択肢 { a: { fx } , b: { p, ok, ng } }。見るだけは fx だけ
  const per = (...keys) => (s, x) => keys.includes(x.period(s).key);
  const L_OK = ['junior', 'middle', 'pro'];
  const EVENTS = [
    // ═══ ① ふだん(16) ═══
    { id: 'ev.daily.nut', kind: 'daily', slot: 'start', w: 10, ch: { a: { fx: [['pop', 3], ['fame', 240]] }, b: { fx: [['hp', 10]] } } },
    { id: 'ev.daily.rain', kind: 'daily', slot: 'start', w: 10, ch: { a: { fx: [['st', 'wise', S]] }, b: { p: 0.5, ok: [['st', 'life', M]], ng: [['hp', -10]] } } },
    { id: 'ev.daily.night', kind: 'daily', slot: 'start', w: (s, x) => (x.hpRatio(s) < 0.3 ? 2 : 10), ch: { a: { fx: [['hp', 10]] }, b: { fx: [['str', -20], ['buff', 'neboke']] } } },
    { id: 'ev.daily.kids', kind: 'daily', slot: 'start', w: (s) => (s.pop >= 60 ? 18 : 10), ch: { a: { fx: [['pop', 3], ['hp', -10]] }, b: { fx: [['pop', 6], ['popHi', 4]] } } },
    { id: 'ev.daily.sweets', kind: 'daily', slot: 'start', w: 10, ch: { a: { need: { fame: 400 }, fx: [['fame', -400], ['buff', 'gokigen'], ['ama', 3]] }, b: { fx: [['fear', 3]] } } }, // 甘やかす=甘え・がまん=恐れ(2026-12-09)
    { id: 'ev.daily.book', kind: 'daily', slot: 'start', w: 10, ch: { a: { fx: [['st', 'wise', S], ['buff', 'hirameki']] }, b: { fx: [['hp', 10]] } } },
    { id: 'ev.daily.chase', kind: 'daily', slot: 'start', w: (s, x) => (x.hpRatio(s) < 0.3 ? 3 : 10), ch: { a: { fx: [['st', 'eva', S]] }, b: { fx: [['str', -10]] } } },
    { id: 'ev.daily.juggler', kind: 'daily', slot: 'start', w: 10, ch: { a: { fx: [['st', 'hit', S]] }, b: { fx: [['str', -10]] } } },
    { id: 'ev.daily.arm', kind: 'daily', slot: 'start', w: 10, ch: { a: { p: 0.6, ok: [['st', 'pow', M]], ng: [['hp', -10]] }, b: { fx: [['str', -10]] } } },
    { id: 'ev.daily.dream', kind: 'daily', slot: 'start', w: 8, ch: { a: { fx: [['loy', 3]] }, b: { fx: [['loy', 6], ['hp', -10]] } } },
    { id: 'ev.daily.picky', kind: 'daily', slot: 'start', w: 8, ch: { a: { fx: [['st', 'tough', S], ['str', 10]] }, b: { fx: [['str', -10]] } } },
    // 2026-11-13 社長 r1113-037: たまに、育成する子がアイテムを拾ってくる(見るだけ・中身は決まった乱数)
    { id: 'ev.daily.find', kind: 'daily', slot: 'start', w: 5, repeat: true, when: (s, x) => !x.giftedNow(s, 'find'), ch: { fx: [['item', 'find']] } },
    { id: 'ev.daily.mirror', kind: 'daily', slot: 'start', w: (s) => (s.pop >= 60 ? 14 : 8), ch: { a: { fx: [['pop', 3], ['ama', 3]] }, b: { fx: [['st', 'hit', S], ['fear', 3]] } } }, // 褒める=甘え・練習させる=恐れ(2026-12-09)
    { id: 'ev.daily.lost', kind: 'daily', slot: 'start', w: 8, ch: { a: { fx: [['pop', 3], ['hp', -10]] }, b: { fx: [['hp', 10]] } } },
    // 間合いの稽古(2026-11-13 社長: 間合い適性を出来事の選択肢でも上げる)。上げられる間合いが残っていて、出来事で上げた数が上限より少ないときだけ
    { id: 'ev.daily.range', kind: 'daily', slot: 'start', w: 8, repeat: true, when: (s, x) => s.turn >= 3 && x.aptRoom(s), ch: { a: { fx: [['apt', 'best'], ['hp', -10]] }, b: { fx: [['apt', 'low'], ['hp', -10]] } } },
    { id: 'ev.daily.map', kind: 'daily', slot: 'start', w: 6, when: per(...L_OK), ch: { fx: [['buff', 'hirameki']] } },
    { id: 'ev.daily.gift', kind: 'daily', slot: 'start', w: (s) => (s.pop >= 60 ? 14 : 6), ch: { fx: [['hp', 10]] } },
    { id: 'ev.daily.alone', kind: 'daily', slot: 'start', w: (s, x) => (x.loyal(s) >= 70 ? 14 : 4), when: (s, x) => x.loyal(s) >= 50, ch: { fx: [['st', 'main', S]] } },

    // ═══ ③ 編成(8)。トレーニングの結果のあと ═══
    { id: 'ev.team.selfdrill', kind: 'team', slot: 'after', w: 10, pickA: (s, x) => x.team(s, (m, i) => s.bond[i] >= 40),
      ch: { a: { fx: [['st', 'cheer', S], ['mas', 1], ['bond', 'cheer', 10]] }, b: { fx: [['hp', 10]] } } },
    { id: 'ev.team.senpai', kind: 'team', slot: 'after', w: 8, pickA: (s, x) => x.team(s, (m) => m.kind === 'raised' && x.rankAtLeast(m.rank, 'B')),
      ch: { a: { fx: [['buff', 'hirameki']] }, b: { p: 0.5, ok: [['st', 'main', M]], ng: [] } } },
    { id: 'ev.team.fight', kind: 'team', slot: 'after', w: 6, pickPair: (s, x) => x.pair(s, (a, b) => x.typeOf(a) && x.typeOf(a) === x.typeOf(b)),
      ch: { a: { fx: [['bond', 'cheer', 5], ['bond', 'cheer2', 5]] }, b: { fx: [['st', 'main', M], ['buff', 'futekusare']] } } },
    { id: 'ev.team.base', kind: 'team', slot: 'after', w: 6, pickA: (s, x) => x.team(s, (m, i) => m.kind === 'base' && !(s.ev.boost || {})[i]),
      ch: { a: { fx: [['flag', 'baseBoost']] }, b: { fx: [['bond', 'cheer', 5], ['str', -5]] } } }, // b はそっと見守る(Fable ①-16: 選択肢が1つだけだった)
    { id: 'ev.team.friend', kind: 'team', slot: 'after', w: 12, pickA: (s, x) => x.team(s, (m) => m.friend === true || m.from === 'friend'),
      ch: { a: { fx: [['bond', 'cheer', 10]] } } },
    // 2026-11-13 社長 r1113-037: 育成する子と同じ血統(主血統)の編成の子が、いっしょにトレーニングしたあとにアイテムをくれる(中身は血統ごと)
    { id: 'ev.team.kin', kind: 'team', slot: 'after', w: 14, repeat: true, when: (s, x) => !x.giftedNow(s, 'kin'), pickA: (s, x) => x.kinJoined(s),
      ch: { a: { fx: [['item', 'kin'], ['bond', 'cheer', 5]] }, b: { fx: [['st', 'cheer', S], ['bond', 'cheer', 10]] } } },
    { id: 'ev.team.typeskill', kind: 'team', slot: 'after', w: 8, pickA: (s, x) => x.team(s, (m) => Boolean(TYPE_STAT[x.typeOf(m)])),
      ch: { a: { fx: [['st', 'type', S], ['buff', 'hirameki']] } } },
    { id: 'ev.team.sync', kind: 'team', slot: 'after', w: 8, pickPair: (s, x) => x.pair(s, (a, b, i, j) => s.bond[i] >= 60 && s.bond[j] >= 60),
      ch: { fx: [['buff', 'iki']] } },
    // タッグの値をはじめて超えた子(子ごとに1回。同じ出来事は1回までの決まりの外)
    { id: 'ev.team.tagwake', kind: 'team', slot: 'after', w: 40, repeat: true, pickA: (s, x) => ((s.ev.tag || []).length >= 3 ? [] : x.team(s, (m, i) => s.bond[i] >= x.BOND.tag && !(s.ev.tag || []).includes(i))), // 1回の育成で3体まで
      ch: { fx: [['flag', 'tagSeen']] } },

    // ═══ ④ 育てる子(6) ═══
    { id: 'ev.self.peakin', kind: 'self', slot: 'fixed', when: (s, x) => x.peakEdge(s) === 'in', ch: { fx: [['buff', 'yaruki']] } },
    { id: 'ev.self.peakout', kind: 'self', slot: 'fixed', when: (s, x) => x.peakEdge(s) === 'out', ch: { a: { fx: [['hp', 10]] }, b: { fx: [['st', 'main', S], ['str', 20]] } } },
    { id: 'ev.self.slump', kind: 'self', slot: 'start', w: 30, when: (s) => (s.ev.bad || 0) >= 3, ch: { a: { fx: [['str', -20], ['hp', 10]] }, b: { fx: [['buff', 'yaruki']] } } },
    { id: 'ev.self.favtrain', kind: 'self', slot: 'start', w: 20, when: (s, x) => Boolean(x.favCand(s)), ch: { fx: [['flag', 'fav']] } },
    { id: 'ev.self.selfish', kind: 'self', slot: 'start', w: 25, when: (s, x) => x.loyal(s) <= 30 && s.turn >= 4, ch: { a: { fx: [['str', -20], ['ama', 3]] }, b: { fx: [['fear', 3], ['buff', 'futekusare']] } } }, // 聞いてあげる=甘え・叱る=恐れ(2026-12-09)
    // 育成の記念日(2026-11-13 社長): 育て始めて1年(ジュニア期8月=ターン13)のはじめに一度きり。体力が上限の50%回復・ストレス −10。ほかの病気などで出せなければ2ターンまで待つ
    { id: 'ev.self.anniv', kind: 'self', slot: 'fixed', when: (s) => s.turn >= ANNIV_TURN && s.turn <= ANNIV_TURN + 2, ch: { fx: [['hp', 30], ['str', -10]] } },
    { id: 'ev.self.clingy', kind: 'self', slot: 'start', w: 12, when: (s, x) => x.loyal(s) >= 80, ch: { a: { fx: [['loy', 3], ['str', -10]] } } },

    // ═══ ⑤ 期の目標(ジュニア・ミドル・プロのはじめ)と季節の行事(決まって起きる) ═══
    { id: 'ev.goal.pick', kind: 'goal', slot: 'fixed', repeat: true, when: (s, x) => { const p = x.period(s); return L_OK.includes(p.key) && p.at <= 2 && !(s.ev.goal && s.ev.goal[p.key]); },
      ch: { a: { fx: [['goal', 'star']] }, b: { fx: [['goal', 'toku']] }, c: { fx: [['goal', 'naka']] } } },
    { id: 'ev.goal.done', kind: 'goal', slot: 'cup', result: true, ch: { fx: [] } },
    { id: 'ev.goal.miss', kind: 'goal', slot: 'cup', result: true, ch: { fx: [] } },
    // 季節: id の最後の数字 = 何年目(1 ジュニア・2 ミドル・3 プロ)
    { id: 'ev.season.jan1', kind: 'season', slot: 'fixed', ch: { a: { lottery: 'omikuji' } } },
    { id: 'ev.season.jan2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['flag', 'goalPlus']] }, b: { fx: [['hp', 10], ['str', -10]] } } },
    { id: 'ev.season.jan3', kind: 'season', slot: 'fixed', ch: { fx: [['bond', 'aid', 10]] } },
    { id: 'ev.season.apr1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['bond', 'team', 5]] }, b: { fx: [['hp', 10]] } } },
    { id: 'ev.season.apr2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['pop', 6]] }, b: { fx: [['str', -20]] } } },
    { id: 'ev.season.apr3', kind: 'season', slot: 'fixed', ch: { fx: [['loy', 3], ['str', -10]] } },
    { id: 'ev.season.aug1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'hit', S]] }, b: { fx: [['hp', 10]] } } },
    { id: 'ev.season.aug2', kind: 'season', slot: 'fixed', ch: { a: { p: 0.6, ok: [['st', 'pow', M], ['pop', 3]], ng: [['hp', -10]] }, b: { fx: [['str', -10]] } } },
    { id: 'ev.season.aug3', kind: 'season', slot: 'fixed', ch: { fx: [['str', -30]] } },
    { id: 'ev.season.oct1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['pop', 6]] }, b: { fx: [['pop', 3], ['loy', 3]] } } },
    { id: 'ev.season.oct2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['fame', 800], ['hp', -10]] }, b: { fx: [['fame', 320]] } } },
    { id: 'ev.season.oct3', kind: 'season', slot: 'fixed', ch: { fx: [['buff', 'hirameki']] } },
    { id: 'ev.season.dec1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'life', S], ['hp', -10]] }, b: { fx: [['hp', 10]] } } },
    { id: 'ev.season.dec2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['loy', 6]] }, b: { fx: [['buff', 'yaruki']] } } },
    { id: 'ev.season.dec3', kind: 'season', slot: 'fixed', ch: { fx: [['buff', 'yaruki']] } },
    // クリスマス(r1207-046・社長「モンサクでハロウィンとかクリスマスイベントいいね」)。12月に「年の瀬」の代わりに出る(XMAS_RATE)。効き目の大きさは同じ年のハロウィンとそろえた
    { id: 'ev.season.xmas1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['pop', 6]] }, b: { fx: [['pop', 3], ['loy', 3]] } } },
    { id: 'ev.season.xmas2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['fame', 800], ['hp', -10]] }, b: { fx: [['fame', 320]] } } },
    { id: 'ev.season.xmas3', kind: 'season', slot: 'fixed', ch: { fx: [['buff', 'gokigen']] } },
    // 決まった月に「遊ぶ」と起きる出来事(r1207-046 追記2・社長「サクセス中の決まった日」「遊びをしてもそんしないようなやつ」「イベントごとに変えたい。選択肢もほしい」「毎年内容が違う」)。
    //   2月 バレンタイン・7月 七夕・10月 ハロウィン・12月 クリスマス × 1〜3年目(ジュニア・ミドル・プロ)。その月のターンに遊んだあとに必ず出る(playDue)。デビュー・最後の期では出ない。
    //   どの選択肢も、遊ぶのふだんの効果(体力・ストレス・甘え度)に足して能力が上がる(練習1回ぶん前後)
    { id: 'ev.season.pfeb1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'wise', M], ['st', 'hit', M]] }, b: { fx: [['st', 'pow', M], ['st', 'tough', M]] } } },
    { id: 'ev.season.pfeb2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'all', S], ['bond', 'team', 5]] }, b: { fx: [['st', 'all', S], ['pop', 3]] } } },
    { id: 'ev.season.pfeb3', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'main', L], ['loy', 3]] }, b: { fx: [['st', 'all', S], ['buff', 'gokigen']] } } },
    { id: 'ev.season.pjul1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'pow', L]] }, b: { fx: [['st', 'wise', L]] } } },
    { id: 'ev.season.pjul2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'hit', M], ['st', 'eva', M]] }, b: { fx: [['st', 'main', L]] } } },
    { id: 'ev.season.pjul3', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'all', S], ['buff', 'yaruki']] }, b: { fx: [['st', 'all', S], ['str', -10]] } } },
    { id: 'ev.season.poct1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'pow', M], ['st', 'tough', M]] }, b: { fx: [['st', 'hit', M], ['st', 'wise', M]] } } },
    { id: 'ev.season.poct2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'eva', L]] }, b: { fx: [['st', 'hit', L]] } } },
    { id: 'ev.season.poct3', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'all', S], ['fame', 400]] }, b: { fx: [['st', 'main', L], ['pop', 3]] } } },
    { id: 'ev.season.pdec1', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'hit', M], ['st', 'eva', M]] }, b: { fx: [['st', 'pow', M], ['st', 'tough', M]] } } },
    { id: 'ev.season.pdec2', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'all', S], ['bond', 'team', 5]] }, b: { fx: [['st', 'all', S], ['buff', 'gokigen']] } } },
    { id: 'ev.season.pdec3', kind: 'season', slot: 'fixed', ch: { a: { fx: [['st', 'eva', L]] }, b: { fx: [['st', 'main', L]] } } },
    { id: 'ev.season.finaljan', kind: 'season', slot: 'fixed', ch: { fx: [['loy', 6], ['str', -10]] } },
    { id: 'ev.season.finalapr', kind: 'season', slot: 'fixed', ch: { fx: [['loy', 3], ['str', -20]] } },

    // ═══ ⑥ 小さな賭け(2)。おみくじは 1月の初もうで(1年目)の a から ═══
    { id: 'ev.small.omikuji', kind: 'small', slot: 'none', ch: { fx: [] } },
    { id: 'ev.small.nut', kind: 'small', slot: 'start', w: 6, when: per(...L_OK),
      ch: { a: { need: { fame: 640 }, p: 0.6, pay: 640, ok: [['st', 'rand', M]], ng: [['hp', -20]], scene: { ok: 'ev.small.nut.ok', ng: 'ev.small.nut.ng' } }, b: { fx: [['str', -5]] } } },

    // ═══ ⑦ 体調(3+帰ってきた) ═══
    { id: 'ev.body.injury', kind: 'body', slot: 'start', w: 60, when: (s, x) => x.hpRatio(s) <= 0.2 && !s.cond, ch: { a: { fx: [['hp', 10]] }, b: { fx: [['flag', 'injRisk']] } } },
    { id: 'ev.body.runaway', kind: 'body', slot: 'start', w: 60, when: (s) => s.stress >= 80 && !s.cond, ch: { a: { fx: [['str', -30], ['hp', 10]] }, b: { fx: [['str', -10]] } } },
    { id: 'ev.body.healed', kind: 'body', slot: 'fixed', repeat: true, when: (s) => s.ev.healed === 'injury' || s.ev.healed === 'ill', ch: { fx: [['loy', 3]] } },
    { id: 'ev.body.home', kind: 'body', slot: 'fixed', repeat: true, when: (s) => s.ev.healed === 'away', ch: { a: { fx: [['loy', 6], ['str', -10]] }, b: { fx: [['fear', 6]] } } },

    // ═══ ⑧ 大会まわり(3)。ライバルの前触れは TOURNAMENT §8b の出し方が決まってから(EVENTS §9) ═══
    { id: 'ev.cup.eve', kind: 'cup', slot: 'start', w: 40, when: (s, x) => x.bigCupTonight(s), ch: { a: { fx: [['hp', 10]] }, b: { fx: [['flag', 'guts']] } } },
    { id: 'ev.cup.interview', kind: 'cup', slot: 'cup', when: (s, x, o) => o.won === true && s.pop >= 60, ch: { a: { fx: [['pop', 6]] }, b: { fx: [['loy', 3]] } } },
    { id: 'ev.cup.after', kind: 'cup', slot: 'cup', when: (s, x, o) => o.won === false && !s.over, ch: { a: { fx: [['str', -20]] }, b: { fx: [['buff', 'yaruki'], ['str', 10]] } } },
  ].map(e => Object.freeze(e));
  const BY_ID = Object.freeze(Object.fromEntries(EVENTS.map(e => [e.id, e])));
  const OMIKUJI = Object.freeze([
    { key: 'great', p: 0.15, fx: [['st', 'all', S], ['buff', 'yaruki']] },
    { key: 'good', p: 0.55, fx: [['st', 'rand', S]] },
    { key: 'bad', p: 0.30, fx: [] }, // 損はしない(助手が笑い飛ばす)
  ]);
  const HEAD = Object.freeze({ uniq: 'メインのお話', daily: '育成イベント', self: '育成イベント', goal: '育成イベント', season: '育成イベント', small: '育成イベント', body: '育成イベント', cup: '育成イベント', team: '編成の子のイベント' });

  // ---- 部品を作る(芯から呼ぶ)。h = 芯の内部の関数 ----
  const create = (h) => {
    const { KEYS, rngOf, periodOf, monthOf, clamp, num, r2, unitOf, addStat, addLoyalRaw, recover, addStress, addBond, loyalOf, aptMult, gainPts, popGain, BOND, FORCED, typeOf, peakOf, TOTAL_TURNS } = h;
    const clone = (o) => JSON.parse(JSON.stringify(o));
    const RANKS = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'M'];

    // 固有イベント(その助手だけの出来事・data/monhero-success-arc.js の uniq)。芯が h.arc に表を渡す。決まった期のどこかで1回だけ
    const ARCS = h.arc && typeof h.arc === 'object' ? h.arc : {};
    const UNIQ = Object.freeze([].concat(...Object.entries(ARCS).map(([aid, a]) => (a && Array.isArray(a.uniq) ? a.uniq : [])
      .filter(u => u && typeof u.id === 'string' && u.ch).map(u => Object.freeze({ ...u, aid, ...(a.since ? { since: a.since } : {}), kind: 'uniq', slot: 'fixed' })))));
    const BYX = Object.freeze({ ...BY_ID, ...Object.fromEntries(UNIQ.map(u => [u.id, u])) });
    const uniqDue = (s) => {
      const ev = evOf(s);
      for (const u of UNIQ) {
        if (u.aid !== s.aid || ev.seen.includes(u.id) || s.turn < u.from || s.turn > u.to + 2 || (u.since && s.rankBeta !== u.since) || (u.ep && num(s.astory && s.astory.ep) < u.ep)) continue; // since … その版で始めた育成だけ(4 = β4)・ep … その話を見たあとにだけ出る
        if (s.turn >= u.to || rngOf(s.id, s.turn, 'uniq', u.id)() < num(u.rate, 0.35)) return u;
      }
      return null;
    };
    // 保存の形(s.ev)。読めない値は既定に直す(CLAUDE.md ⑦)
    const norm = (raw) => {
      const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
      const n = (v, d, lo, hi) => (v !== null && v !== '' && Number.isFinite(Number(v)) ? clamp(Math.round(Number(v)), lo, hi) : d);
      const strs = (v, max) => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.length <= 48).slice(0, max) : []);
      const out = {
        v: VERSION, seen: strs(o.seen, 128), gap: n(o.gap, 0, 0, 99), lastTurn: n(o.lastTurn, 0, 0, 99), n: n(o.n, 0, 0, 999),
        buff: (Array.isArray(o.buff) ? o.buff : []).filter(b => b && BUFFS[b.k]).slice(0, BUFF_MAX).map(b => ({ k: b.k, left: n(b.left, BUFFS[b.k].left, 0, 9), ...(Number.isInteger(b.with) ? { with: clamp(b.with, 0, 5) } : {}) })),
        goal: {}, flags: {}, boost: {}, ...(Array.isArray(o.mem) && o.mem.some(k => typeof k === 'string' && hasOwn(MEMENTO, k)) ? { mem: [...new Set(o.mem.filter(k => typeof k === 'string' && hasOwn(MEMENTO, k)))] } : {}), tag: (Array.isArray(o.tag) ? o.tag : []).filter(i => Number.isInteger(i) && i >= 0 && i < 6).slice(0, 6),
        fav: typeof o.fav === 'string' && KEYS.includes(o.fav) ? o.fav : null, bad: n(o.bad, 0, 0, 99), condWas: ['injury', 'ill', 'away'].includes(o.condWas) ? o.condWas : null,
        healed: ['injury', 'ill', 'away'].includes(o.healed) ? o.healed : null, rolled: {}, seasons: {}, pend: null,
      };
      if (o.goal && typeof o.goal === 'object') for (const k of ['junior', 'middle', 'pro']) if (['star', 'toku', 'naka'].includes(o.goal[k])) out.goal[k] = o.goal[k];
      if (o.flags && typeof o.flags === 'object') { if (o.flags.goalPlus === true) out.flags.goalPlus = true; for (const k of ['injRisk', 'guts', 'gift_kin', 'gift_find']) if (Number.isInteger(o.flags[k])) out.flags[k] = clamp(o.flags[k], 0, 99); }
      if (o.boost && typeof o.boost === 'object') for (const [k, v] of Object.entries(o.boost)) if (/^[0-5]$/.test(k) && Number.isFinite(Number(v))) out.boost[k] = clamp(Number(v), 0, 10);
      if (o.rolled && typeof o.rolled === 'object') for (const sl of SLOTS) if (Number.isInteger(o.rolled[sl])) out.rolled[sl] = o.rolled[sl];
      if (o.seasons && typeof o.seasons === 'object') for (const y of ['junior', 'middle', 'pro']) if (Array.isArray(o.seasons[y])) out.seasons[y] = o.seasons[y].filter(m => SEASON_MONTHS.includes(m)).slice(0, 5);
      if (o.pend && typeof o.pend === 'object' && BYX[o.pend.id] && SLOTS.includes(o.pend.slot)) {
        const p = o.pend; out.pend = { id: p.id, slot: p.slot, turn: n(p.turn, 1, 1, 99) };
        for (const k of ['cheer', 'cheer2']) if (Number.isInteger(p[k])) out.pend[k] = clamp(p[k], 0, 5);
        if (typeof p.won === 'boolean') out.pend.won = p.won;
        if (['star', 'toku', 'naka'].includes(p.goal) && ['junior', 'middle', 'pro'].includes(p.gkey)) { out.pend.goal = p.goal; out.pend.gkey = p.gkey; }
      }
      return out;
    };
    const evOf = (s) => (s.ev && s.ev.v === VERSION ? s.ev : (s.ev = norm(s.ev)));

    // ---- 条件で使う部品(x) ----
    const hpRatio = (s) => (s.hpMax > 0 ? s.hp / s.hpMax : 0);
    const mainStat = (s) => KEYS.slice().sort((a, b) => (aptMult(s.species, b) - aptMult(s.species, a)) || (KEYS.indexOf(a) - KEYS.indexOf(b)))[0];
    const team = (s, fn) => s.team.map((m, i) => (fn(m, i) ? i : -1)).filter(i => i >= 0);
    const pair = (s, fn) => { const out = []; for (let i = 0; i < s.team.length; i++) for (let j = i + 1; j < s.team.length; j++) if (fn(s.team[i], s.team[j], i, j)) out.push([i, j]); return out; };
    const rankAtLeast = (r, min) => RANKS.indexOf(r) >= RANKS.indexOf(min);
    const tOf = (m) => { const t = m && typeOf ? typeOf[m.species] : null; return t ? (typeof t === 'string' ? t : t.main || null) : null; }; // タイプの表は { main, sub }
    const peakEdge = (s) => {
      const pk = peakOf ? peakOf(s.type) : null; if (!pk || s.turn < 2) return null;
      const pkey = periodOf(s.turn).key; if (pkey === 'debut' || pkey === 'final') return null;
      const f = (s.turn - 1) / TOTAL_TURNS; const f0 = (s.turn - 2) / TOTAL_TURNS;
      if (f >= pk.from && f0 < pk.from && f < pk.to) return 'in';
      // 山の終わりは、目標を決める出来事などと重なって見送られても、3ターンのうちに必ず1度出す(早熟だけ1度も出なかった・2026-12-22)
      if (f >= pk.to && f - 3 / TOTAL_TURNS < pk.to && !evOf(s).seen.includes('ev.self.peakout')) return 'out';
      return null;
    };
    const favCand = (s) => { const k = KEYS.find(k => num(s.trainXp && s.trainXp[`train:${k}`]) >= 4); return evOf(s).fav ? null : (k || null); };
    // ★★★・👑 の前の晩: 期の最後のターン(強制大会が星3以上)か、最後の期のヒーローズファイナルの前
    const bigCupTonight = (s) => { const p = periodOf(s.turn); if (p.left !== 1) return false; if (p.key === 'final') return true; const f = FORCED[p.key]; return Boolean(f && f.star >= 3); };
    const lineMain = (sp) => { const l = typeof h.lineOf === 'function' ? h.lineOf(sp) : null; return l && l.main ? l.main : null; };
    // いまのトレーニングに来た編成の子のうち、育成する子と主血統が同じ子(芯の s.last.members)
    const kinJoined = (s) => { const me = lineMain(s.species); const mem = s.last && Array.isArray(s.last.members) ? s.last.members : []; return me ? mem.filter(i => Number.isInteger(i) && s.team[i] && lineMain(s.team[i].species) === me) : []; };
    const giftedNow = (s, kind) => { const t = s.ev && s.ev.flags ? num(s.ev.flags[`gift_${kind}`]) : 0; return t > 0 && s.turn - t < GIFT_GAP; };
    // その出来事でもらえる物(開いたときと選んだときで同じになるよう、決まった乱数とその子から決める)
    const giftOf = (s, kind, cheer) => {
      if (kind === 'kin') { const m = s.team[cheer]; const g = m ? KIN_GIFT[lineMain(m.species)] : null; return g || (m && Array.isArray(m.top) && m.top[0] ? `fruit_${m.top[0]}` : 'fruit_life'); }
      return FIND_POOL[Math.floor(rngOf(s.id, s.turn, 'find')() * FIND_POOL.length)];
    };
    const X = { kinJoined, giftedNow, aptRoom: (s) => typeof h.aptUpRoom === 'function' && [0, 1, 2, 3].some(d => h.aptUpRoom(s, d, 'event')), hpRatio, loyal: loyalOf, period: (s) => periodOf(s.turn), team, pair, rankAtLeast, typeOf: tOf, peakEdge, favCand, bigCupTonight, BOND };

    // ---- 何年目か(ジュニア=1・ミドル=2・プロ=3)と、その年に出る季節の行事 ----
    const yearOf = (s) => ({ junior: 1, middle: 2, pro: 3 })[periodOf(s.turn).key] || 0;
    const seasonsOf = (s, pkey) => {
      const ev = evOf(s); if (ev.seasons[pkey]) return ev.seasons[pkey];
      const rng = rngOf(s.id, 'season', pkey); const m = SEASON_MONTHS.slice();
      for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
      return m.slice(0, SEASON_PER_YEAR).sort((a, b) => a - b);
    };
    // 決まった月に遊んだあとの出来事(その年・その月の1つ。デビュー・最後の期は yearOf が 0 なので出ない)
    const playDue = (s) => {
      const y = yearOf(s); const key = PLAY_DAY_KEY[monthOf(s.turn)]; if (!y || !key) return null;
      const id = `ev.season.${key}${y}`; return BYX[id] && !evOf(s).seen.includes(id) ? BYX[id] : null;
    };
    // その年の12月が「クリスマス」か(育成と年ごとに決まる)
    const xmasYear = (s, pkey) => rngOf(s.id, 'xmas', pkey)() < XMAS_RATE;
    const seasonId = (s, pkey, m, y) => `ev.season.${m === 12 && xmasYear(s, pkey) ? 'xmas' : SEASON_KEY[m]}${y}`;
    // β4 の育成と新しい助手(前の版の育成の順番は変えない)
    const LATE_AIDS = Object.freeze(['sorashido', 'kyuko', 'erubin']);
    const seasonFirst = (s) => s.rankBeta === 4 || LATE_AIDS.includes(s.aid);
    // この月を逃すと出なくなる季節の行事(12月は翌月が無いので、12月そのもの。同じ月に2つ重なるなら、前の行事は1か月早く)。無ければ null
    const seasonLast = (s) => {
      if (!seasonFirst(s)) return null;
      const p = periodOf(s.turn); const mo = monthOf(s.turn); const y = yearOf(s); if (!y) return null;
      const wait = seasonsOf(s, p.key).filter(m => { const id = seasonId(s, p.key, m, y); return !evOf(s).seen.includes(id) && BYX[id]; });
      let end = 13; let hit = null;
      for (const m of wait.slice().sort((a, b) => b - a)) { end = Math.min(m + 2, 12, end - 1); if (mo >= m && mo >= end) hit = m; } // 後ろに行事が控えていれば、締め切りはその分早い
      return hit === null ? null : BYX[seasonId(s, p.key, hit, y)];
    };
    // 決まって起きるもの(ターンのはじめ)。前のターンにほかが出て見送ったものは、次の月まで待つ
    const fixedDue = (s) => {
      const ev = evOf(s); const p = periodOf(s.turn); const mo = monthOf(s.turn);
      const seen = (id) => ev.seen.includes(id);
      const last = seasonLast(s); if (last) return last; // 逃すと消える行事が先。ほかの出来事は次のターンに回る(治った知らせ・助手の出来事はそのまま残る)
      // 行事に譲った伸びどきの知らせは、次のターンに出す
      if (seasonFirst(s) && s.turn > 1 && monthOf(s.turn - 1) === 12) for (const id of ['ev.self.peakin', 'ev.self.peakout']) { const e = BYX[id]; if (!seen(id) && ev.lastTurn === s.turn - 1 && e.when({ ...s, turn: s.turn - 1 }, X, {}) && !BYX['ev.body.healed'].when(s, X, {}) && !BYX['ev.body.home'].when(s, X, {}) && !BYX['ev.goal.pick'].when(s, X, {})) return e; }
      for (const id of ['ev.self.anniv', 'ev.body.home', 'ev.body.healed', 'ev.goal.pick', 'ev.self.peakin', 'ev.self.peakout']) { const e = BYX[id]; if (e.when(s, X, {}) && (e.repeat || !seen(id))) return e; }
      const uq = uniqDue(s);
      if (uq) return uq;
      if (p.key === 'final') { for (const [m, id] of [[1, 'ev.season.finaljan'], [4, 'ev.season.finalapr']]) if (mo >= m && mo <= m + 2 && !seen(id)) return BYX[id]; return null; }
      // 季節の行事は、その月と次の月に出す。お話やほかの決まった出来事に押し出されたときだけ、もう1か月待つ(ミハリ #6869 の残り: oct3 が消えた)
      const y = yearOf(s); if (!y) return null;
      for (const m of seasonsOf(s, p.key)) { const id = seasonId(s, p.key, m, y); if (mo >= m && mo <= m + 2 && !seen(id) && BYX[id]) return BYX[id]; }
      return null;
    };

    // 重み(条件・はじめて見る・何度も見た)。meta = 端末に残る見た回数({ id: 回数 }。無くてもよい)
    const weightOf = (e, s, meta) => {
      let w = typeof e.w === 'function' ? e.w(s, X) : num(e.w, 1);
      const c = meta && typeof meta === 'object' ? num(meta[e.id]) : 0;
      if (meta && typeof meta === 'object') w *= c <= 0 ? RATE.unseen : c >= 3 ? RATE.seenLow : 1;
      return Math.max(0, w);
    };
    // 編成の子を選ぶ(条件に合う子から決まった乱数で)
    const castOf = (e, s, rng) => {
      if (e.pickA) { const c = e.pickA(s, X); if (!c.length) return null; return { cheer: c[Math.floor(rng() * c.length)] }; }
      if (e.pickPair) { const c = e.pickPair(s, X); if (!c.length) return null; const p = c[Math.floor(rng() * c.length)]; return { cheer: p[0], cheer2: p[1] }; }
      return {};
    };
    const lookOf = (p) => (p >= 0.7 ? 'good' : p >= 0.45 ? 'even' : 'risky'); // いけそう / 五分五分 / ちょっとあぶない(数字は言わない・ソラシドだけ p を見せる)
    // その育成で、作り込んだほうの行事を出すか(印の無い途中の育成は null)
    const showOf = (s, id) => (hasOwn(SHOW, id) && num(s && s.sea) >= SHOW[id].since ? SHOW[id] : null);
    const viewOf = (e, s, cast, o) => {
      const sw = showOf(s, e.id); const ech = sw ? showCh(sw) : e.ch;
      const ch = ech && (ech.a || ech.b) ? Object.entries(ech).map(([c, v]) => ({ c, look: v.p ? lookOf(v.p) : (v.lottery ? 'even' : 'safe'), p: v.p || null, ok: !v.need || Object.entries(v.need).every(([k, n]) => num(s[k]) >= n), need: v.need || null, fx: v.fx ? v.fx.map(f => f.slice()) : null })) : [];
      const view = { id: e.id, kind: e.kind, head: HEAD[e.kind] || '育成イベント', lines: sw ? sw.lines : e.id, watch: ch.length === 0, choices: ch, turn: s.turn };
      if (sw) view.show = { kind: sw.show, year: sw.year, mem: sw.mem || null };
      if (cast && Number.isInteger(cast.cheer)) { view.cheer = cast.cheer; view.cheerName = s.team[cast.cheer] && s.team[cast.cheer].name; }
      if (cast && Number.isInteger(cast.cheer2)) { view.cheer2 = cast.cheer2; view.cheer2Name = s.team[cast.cheer2] && s.team[cast.cheer2].name; }
      if (e.kind === 'uniq') { view.aid = e.aid; view.title = e.title || ''; } // 固有イベント(助手1人分のストーリー)
      if (e.id === 'ev.self.favtrain') view.train = favCand(s);
      if (PARTY_IDS.includes(e.id)) view.party = true; // ほかの助手が顔を出す(画面が会っている助手から選ぶ)
      if (e.id === 'ev.team.kin' || e.id === 'ev.daily.find') view.item = giftOf(s, e.id === 'ev.team.kin' ? 'kin' : 'find', cast ? cast.cheer : null);
      if (e.id === 'ev.goal.done' || e.id === 'ev.goal.miss') view.goal = o && o.goal;
      if (e.id === 'ev.cup.eve') { const p = periodOf(s.turn); view.cup = p.key === 'final' ? 'summit' : (FORCED[p.key] && FORCED[p.key].name) || null; }
      return view;
    };

    // 期の目標の判定(強制大会の結果のあと)
    const goalCheck = (s, pkey, won) => {
      const g = evOf(s).goal[pkey]; if (!g) return null;
      const ok = g === 'star' ? won === true : g === 'toku' ? num(s.stats[mainStat(s)]) >= GOAL_LINE[pkey] : s.bond.filter(b => b >= 60).length >= 3;
      return { goal: g, ok };
    };

    // そのすき間で出る出来事(状態は変えない)。o = { seen(端末の見た回数), won, kind }
    const due = (s, slot, o) => {
      const opt = o && typeof o === 'object' ? o : {};
      if (!s || s.over && slot !== 'cup' || !SLOTS.includes(slot)) return null;
      const ev = evOf(s);
      if (ev.pend) return ev.pend.slot === slot ? viewFromPend(s, ev.pend) : null;
      if (ev.rolled[slot] === s.turn) return null;
      const rng = rngOf(s.id, s.turn, 'ev', slot);
      if (slot === 'cup') {
        if (typeof opt.won !== 'boolean') return null;
        if (opt.kind && ['junior', 'middle', 'pro'].includes(opt.kind)) { const g = goalCheck(s, opt.kind, opt.won); if (g) return { e: BYX[g.ok ? 'ev.goal.done' : 'ev.goal.miss'], cast: {}, extra: { goal: g.goal, gkey: opt.kind } }; }
        for (const id of ['ev.cup.interview', 'ev.cup.after']) { const e = BYX[id]; if (e.when(s, X, opt) && !ev.seen.includes(id) && rng() < (opt.won ? RATE.cupWin : RATE.cupLose)) return { e, cast: {} }; }
        return null;
      }
      // 決まった月に遊んだあと: その月の出来事だけ(ランダムの出来事は今までどおり出さない・1ターン2つまでの数に入れない)
      if (slot === 'after' && !s.battle && s.last && s.last.kind === 'play') { const pe = playDue(s); return pe ? { e: pe, cast: {} } : null; }
      // けが・病気の月でも、逃すと消える行事だけは出す(家出は、その場にいないので出さない)
      if (slot === 'start' && !s.battle && !s.acted && s.cond && s.cond.kind !== 'away' && !(s.astory && s.astory.at === s.turn)) { const e = seasonLast(s); if (e) return { e, cast: {} }; }
      if (s.battle || (slot === 'start' && (s.acted || s.cond)) || (slot === 'after' && !(s.last && ['train', 'shugyo'].includes(s.last.kind)))) return null;
      // 1ターンに見せるイベントは最大2つ(r1119-009): 助手のお話を見たターンは、はじめの出来事を出さない(助手の日々は to のあと2ターンまで・季節は次の月へ回る)。
      //   編成の子のイベントが出たターンは、トレーニングのあとのランダムの出来事を出さない(出なかった分は「空いたターン」として次の率に足される)
      //   大会のあとの出来事(期の目標の結果など)は前のターンの終わりに見ているので、この数に入れない(ミハリ #6869: 入れると期の1ターン目の決まった出来事が遅れ、季節の行事が消える)
      if (slot === 'start' && s.astory && s.astory.at === s.turn) return null;
      if (slot === 'after' && s.tevAt === s.turn) return null;
      if (slot === 'start') { const f = fixedDue(s); if (f) return { e: f, cast: {} }; }
      // ランダムの分
      let p = RATE[slot] + Math.min(RATE.gapMax, ev.gap * RATE.gapAdd) + (ev.lastTurn && ev.lastTurn === s.turn - 1 ? RATE.recent : 0);
      if (ev.lastTurn === s.turn) p = 0; // 1ターンに出来事は最大2つ(はじめに決まったものが出たら、あとは出さない)
      const urgent = EVENTS.filter(e => e.slot === slot && (e.id === 'ev.body.injury' || e.id === 'ev.body.runaway') && (!e.when || e.when(s, X, opt)) && (e.repeat || !ev.seen.includes(e.id)));
      if (!(rng() < p) && !(urgent.length && rng() < 0.5)) return null;
      const pool = [];
      for (const e of EVENTS) {
        if (e.slot !== slot || (!e.repeat && ev.seen.includes(e.id))) continue;
        if (e.when && !e.when(s, X, opt)) continue;
        const cast = castOf(e, s, rngOf(s.id, s.turn, 'cast', e.id)); if (!cast) continue;
        const w = weightOf(e, s, opt.seen); if (w > 0) pool.push({ e, cast, w });
      }
      if (!pool.length) return null;
      let x = rng() * pool.reduce((a, b) => a + b.w, 0);
      for (const it of pool) { if (x < it.w) return it; x -= it.w; }
      return pool[pool.length - 1];
    };
    const viewFromPend = (s, p) => {
      const e = BYX[p.id]; const v = viewOf(e, s, { cheer: p.cheer, cheer2: p.cheer2 }, p.goal ? { goal: p.goal } : null);
      return { e, cast: { cheer: p.cheer, cheer2: p.cheer2 }, extra: p.goal ? { goal: p.goal, gkey: p.gkey } : null, view: v };
    };
    // 画面: その出来事を出す(選ぶ前に閉じても、同じ出来事がもう一度出るよう pend に残す)
    const open = (s0, slot, o) => {
      const s = clone(s0); const ev = evOf(s);
      const d = due(s, slot, o);
      if (!d) { if (SLOTS.includes(slot) && !ev.pend && !(slot === 'cup' && !(o && typeof o.won === 'boolean'))) ev.rolled[slot] = s.turn; return { state: s, out: { ev: null } }; }
      if (d.view) return { state: s, out: { ev: d.view } };
      ev.pend = { id: d.e.id, slot, turn: s.turn, ...(Number.isInteger(d.cast.cheer) ? { cheer: d.cast.cheer } : {}), ...(Number.isInteger(d.cast.cheer2) ? { cheer2: d.cast.cheer2 } : {}), ...(d.extra ? d.extra : {}) };
      if (o && typeof o.won === 'boolean') ev.pend.won = o.won;
      ev.rolled[slot] = s.turn;
      return { state: s, out: { ev: viewOf(d.e, s, d.cast, d.extra) } };
    };
    // 見るだけで出せるか(画面の確かめ・試算)
    const peekDue = (s, slot, o) => { const d = due(s, slot, o); return d ? (d.view || viewOf(d.e, s, d.cast, d.extra)) : null; };

    // ---- 結果をかける ----
    const STAT_TARGETS = ['main', 'all', 'rand', 'cheer', 'type'];
    const applyFx = (s, fx, ctx, rng, delta) => {
      const ev = evOf(s);
      const addSt = (k, size) => { const before = s.stats[k]; addStat(s, k, unitOf(s, k) * size); delta.stats[k] = (delta.stats[k] || 0) + (s.stats[k] - before); };
      for (const f of fx) {
        const [op, a, b] = f;
        if (op === 'st') {
          const size = num(b, S);
          if (a === 'all') KEYS.forEach(k => addSt(k, size));
          else if (a === 'main') addSt(mainStat(s), size);
          else if (a === 'rand') addSt(KEYS[Math.floor(rng() * KEYS.length)], size);
          else if (a === 'cheer') { const m = s.team[ctx.cheer]; addSt(m && m.top ? m.top[0] : mainStat(s), size); }
          else if (a === 'type') { const m = s.team[ctx.cheer]; addSt(TYPE_STAT[tOf(m)] || mainStat(s), size); }
          else if (KEYS.includes(a)) addSt(a, size);
        } else if (op === 'loy') { const n = num(a); const l0 = loyalOf(s); const hi = Math.ceil(Math.abs(n) / 2) * Math.sign(n); const lo = n - hi; const toAma = rngOf(s.id, s.turn, 'loyodd')() < 0.5; addLoyalRaw(s, toAma ? hi : lo, toAma ? lo : hi); /* 割り切れない1は甘え・恐れのどちらかへ五分で(2026-12-09 社長「甘えと恐れのバランスを同じに」) */ delta.loyal = (delta.loyal || 0) + (loyalOf(s) - l0); } // 出す数は実際に動いた分(甘え度・恐れ度が上限50なら増えない・r1115-076)
        else if (op === 'ama') { const l0 = loyalOf(s); addLoyalRaw(s, num(a), 0); delta.loyal = (delta.loyal || 0) + (loyalOf(s) - l0); }
        else if (op === 'fear') { const l0 = loyalOf(s); addLoyalRaw(s, 0, num(a)); delta.loyal = (delta.loyal || 0) + (loyalOf(s) - l0); }
        else if (op === 'pop' || (op === 'popHi' && s.pop >= 60)) { const g = num(a) > 0 ? popGain(s, num(a)) : num(a); const b0 = s.pop; s.pop = clamp(s.pop + g, 0, 100); delta.pop = (delta.pop || 0) + (s.pop - b0); }
        else if (op === 'hp') { const b0 = s.hp; recover(s, num(a) / 100); delta.hp = (delta.hp || 0) + (s.hp - b0); }
        else if (op === 'str') { const b0 = s.stress; addStress(s, num(a) > 0 ? num(a) * mod(s, 'stress') : num(a)); delta.stress = (delta.stress || 0) + (s.stress - b0); }
        else if (op === 'bond') {
          const n = num(b); const idx = a === 'aid' ? ['aid'] : a === 'team' ? s.team.map((m, i) => i) : Number.isInteger(ctx[a]) ? [ctx[a]] : [];
          idx.forEach(i => addBond(s, i, n)); if (idx.length) delta.bond = (delta.bond || 0) + n;
        } else if (op === 'buff') addBuff(s, a, ctx, delta);
        else if (op === 'fame') { s.fame = Math.max(0, num(s.fame) + num(a)); if (num(a) > 0) s.fameTotal = num(s.fameTotal) + num(a); delta.fame = (delta.fame || 0) + num(a); }
        else if (op === 'pts') { gainPts(s, num(a)); delta.pts = (delta.pts || 0) + num(a); }
        else if (op === 'apt' && typeof h.addAptUp === 'function') {
          // 間合い適性を1段(芯の上限の中で)。a = 'best' いちばん得意な間合い / 'low' いちばん苦手な間合い / 0〜3
          const g = h.aptGradesOf(s); const R = h.DIST_UP_GRADES;
          const can = [0, 1, 2, 3].filter(d => h.aptUpRoom(s, d, 'event'));
          const d = Number.isInteger(a) ? a : can.slice().sort((x, y) => (a === 'low' ? R.indexOf(g[x]) - R.indexOf(g[y]) : R.indexOf(g[y]) - R.indexOf(g[x])) || x - y)[0];
          if (Number.isInteger(d) && h.addAptUp(s, d, 'event')) delta.apt = { dist: d, from: g[d], grade: h.aptGradesOf(s)[d] };
        }
        else if (op === 'mas') { (s.techs || []).forEach(t => { s.mastery[t] = clamp(num(s.mastery[t]) + num(a), 0, 100); }); delta.mastery = num(a); }
        else if (op === 'item') { const key = giftOf(s, a, ctx.cheer); if (key) { s.bag = s.bag && typeof s.bag === 'object' ? s.bag : {}; s.bag[key] = num(s.bag[key]) + 1; ev.flags[`gift_${a}`] = s.turn; (delta.items = delta.items || []).push(key); } }
        else if (op === 'goal') { const pk = periodOf(s.turn).key; ev.goal[pk] = a; delta.goal = a; }
        else if (op === 'flag') {
          if (a === 'baseBoost' && Number.isInteger(ctx.cheer)) { ev.boost[ctx.cheer] = EFFECT.baseBoost; delta.boost = EFFECT.baseBoost; }
          else if (a === 'tagSeen' && Number.isInteger(ctx.cheer)) { if (!ev.tag.includes(ctx.cheer)) ev.tag.push(ctx.cheer); delta.tagSeen = true; }
          else if (a === 'fav') { ev.fav = favCand(s); delta.fav = ev.fav; }
          else if (a === 'goalPlus') { ev.flags.goalPlus = true; delta.goalPlus = true; }
          else if (a === 'injRisk') { ev.flags.injRisk = s.turn; delta.injRisk = true; }
          else if (a === 'guts') { ev.flags.guts = s.turn; delta.guts = EFFECT.guts; }
        }
      }
    };
    const addBuff = (s, k, ctx, delta) => {
      const ev = evOf(s); const B = BUFFS[k]; if (!B) return;
      const keep = ev.buff.filter(b => b.k !== k);
      const nb = { k, left: B.left }; if (k === 'iki' && Number.isInteger(ctx.cheer)) nb.with = ctx.cheer;
      keep.push(nb); while (keep.length > BUFF_MAX) keep.shift(); // 3つ目が来たら古いほうが消える
      ev.buff = keep; (delta.buffs = delta.buffs || []).push(k);
    };

    // 選ぶ(c = 'a' | 'b' | 'c'。見るだけの出来事は null)。o.grade … 作り込んだ行事のできばえ('miss' | 'good' | 'great'。無ければ good)
    const pick = (s0, c, o) => {
      const s = clone(s0); const ev = evOf(s); const p = ev.pend;
      if (!p) return { state: s0, out: { ok: false, why: 'no-event' } };
      const e = BYX[p.id]; const ctx = { cheer: p.cheer, cheer2: p.cheer2 };
      const sw = showOf(s, p.id); const ech = sw ? showCh(sw) : e.ch; const grade = sw ? (o && GRADES.includes(o.grade) ? o.grade : 'good') : null;
      const hasCh = ech && (ech.a || ech.b);
      const choice = hasCh ? ech[c] : ech;
      if (hasCh && !choice) return { state: s0, out: { ok: false, why: 'bad-choice' } };
      if (choice.need && !Object.entries(choice.need).every(([k, n]) => num(s[k]) >= n)) return { state: s0, out: { ok: false, why: 'need' } };
      const rng = rngOf(s.id, s.turn, 'evpick', p.id, c || '-');
      const delta = { stats: {} }; let res = null; let scene = null;
      if (choice.pay) { s.fame = Math.max(0, num(s.fame) - choice.pay); delta.fame = -choice.pay; }
      if (choice.lottery === 'omikuji') {
        let x = rng(); let hit = OMIKUJI[OMIKUJI.length - 1]; for (const o of OMIKUJI) { if (x < o.p) { hit = o; break; } x -= o.p; }
        res = hit.key; scene = `ev.small.omikuji.${hit.key}`; applyFx(s, hit.fx, ctx, rng, delta); if (!ev.seen.includes('ev.small.omikuji')) ev.seen.push('ev.small.omikuji');
      } else if (choice.p) {
        const win = rng() < choice.p; res = win ? 'ok' : 'ng'; scene = choice.scene ? choice.scene[res] : `${p.id}.${c}.${res}`; // 結果の文: 台本 random.js の <出来事>.<選択肢>.ok / .ng
        applyFx(s, win ? choice.ok : choice.ng, ctx, rng, delta);
      } else applyFx(s, (grade && choice.by[grade]) || choice.fx || [], ctx, rng, delta);
      if (sw && sw.mem && !(ev.mem || []).includes(sw.mem)) { ev.mem = [...(ev.mem || []), sw.mem]; delta.mem = sw.mem; } // 記念の品
      // 期の目標の結果(ごほうびは達成のときだけ・願い札で ×1.5)
      if ((e.id === 'ev.goal.done') && p.goal && GOAL_REWARD[p.goal]) {
        const mul = ev.flags.goalPlus ? 1.5 : 1;
        applyFx(s, GOAL_REWARD[p.goal].map(([op, a, b]) => (op === 'st' ? [op, a, b * mul] : op === 'bond' ? [op, a, Math.round(b * mul)] : [op, Math.round(a * mul)])), ctx, rng, delta);
      }
      if (e.id === 'ev.body.healed' || e.id === 'ev.body.home') ev.healed = null;
      if (!ev.seen.includes(e.id)) ev.seen.push(e.id); // repeat の出来事も記録は残す(出すかどうかは when が決める)
      ev.pend = null; ev.gap = 0; ev.lastTurn = s.turn; ev.n += 1;
      return { state: s, out: { ok: true, id: e.id, c: hasCh ? c : null, res, scene, next: hasCh ? `${sw ? sw.lines : e.id}.${c}` : null, delta, ...(grade ? { grade } : {}) } }; // 台本エンジン: event(next) → 結果があれば event(scene)
    };

    // ---- 芯が読む効き(ひとときの状態・旗) ----
    const has = (s, k) => Boolean(s && s.ev && Array.isArray(s.ev.buff) && s.ev.buff.some(b => b.k === k));
    const memSum = (ev, key) => (Array.isArray(ev.mem) ? ev.mem.reduce((x, k) => x + (hasOwn(MEMENTO, k) ? num(MEMENTO[k][key]) : 0), 0) : 0); // 記念の品の効き目の合計
    const mod = (s, k, a) => {
      const ev = s && s.ev; if (!ev || typeof ev !== 'object') return k === 'stress' || k === 'inj' ? 1 : 0;
      switch (k) {
        case 'great': return (has(s, 'yaruki') ? EFFECT.great : 0) + memSum(ev, 'great');
        case 'sab': return has(s, 'neboke') ? EFFECT.sab : 0;
        case 'stress': return has(s, 'gokigen') ? EFFECT.stress : 1;
        case 'tech': return (has(s, 'hirameki') ? EFFECT.tech : 0) + memSum(ev, 'tech');
        case 'scold': return has(s, 'futekusare') ? EFFECT.scold : 0;
        case 'iki': return Array.isArray(ev.buff) && ev.buff.some(b => b.k === 'iki' && b.with === a) ? EFFECT.iki : 0;
        case 'boost': return ev.boost && Number.isFinite(Number(ev.boost[a])) ? Number(ev.boost[a]) : 0;
        case 'fail': return (ev.fav && ev.fav === a ? EFFECT.fav : 0) - memSum(ev, 'safe');
        case 'inj': return ev.flags && ev.flags.injRisk === s.turn ? EFFECT.inj : 1;
        case 'guts': return (ev.flags && ev.flags.guts === s.turn ? EFFECT.guts : 0) + memSum(ev, 'guts');
        case 'issa': return (has(s, 'yaruki') ? EFFECT.issaUp : 0) + (has(s, 'futekusare') ? EFFECT.issaDown : 0);
        default: return 0;
      }
    };
    // ターンを閉じるとき(芯の endTurn が s.last を消す前に呼ぶ)
    const tick = (s) => {
      const ev = evOf(s); const last = s.last || {};
      ev.buff = ev.buff.map(b => (b.k === 'hirameki' ? (last.kind === 'shugyo' ? null : b) : { ...b, left: b.left - 1 })).filter(b => b && (b.k === 'hirameki' || b.left > 0));
      if (last.kind === 'train' || last.kind === 'shugyo') ev.bad = ['fail', 'sab'].includes(last.res) ? ev.bad + 1 : 0;
      if (ev.lastTurn !== s.turn) ev.gap = Math.min(99, ev.gap + 1);
      const now = s.cond ? s.cond.kind : null;
      if (ev.condWas && !now) ev.healed = ev.condWas;
      ev.condWas = now;
      if (ev.pend && ev.pend.turn < s.turn) ev.pend = null; // 前のターンの出し残し(ふつうは無い)
      if (ev.bad >= 3 && ev.seen.includes('ev.self.slump')) ev.bad = 0;
      return s;
    };
    const buffs = (s) => (s && s.ev && Array.isArray(s.ev.buff) ? s.ev.buff.filter(b => BUFFS[b.k]).map(b => ({ k: b.k, icon: BUFFS[b.k].icon, name: BUFFS[b.k].name, text: BUFFS[b.k].text, long: BUFFS[b.k].long, good: BUFFS[b.k].good !== false, left: b.k === 'hirameki' ? null : b.left, with: b.with })) : []);

    return Object.freeze({ VERSION, LIST: EVENTS, BY_ID: BYX, UNIQ, BUFFS, EFFECT, RATE, OMIKUJI, GOAL_LINE, GOAL_REWARD, XMAS_RATE, PARTY_IDS, PLAY_DAY_KEY, SHOW, SEA_V, MEMENTO, showCh, showOf, xmasYear, norm, due: peekDue, open, pick, mod, tick, buffs, STAT_TARGETS, lookOf,
      buff: (s, k, ctx) => { const d = {}; addBuff(s, k, ctx || {}, d); return d; } }); // 芯の血統ごとのお話がしばらく効く状態を足す(r1209-001 ①)
  };

  const api = Object.freeze({ VERSION, LIST: EVENTS, BY_ID, BUFFS, RATE, SLOTS, SHOW, SEA_V, MEMENTO, create });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MONHERO_SUCCESS_EVENTS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
