const CARD_TACTIC_LIFE = [90, 80, 70, 60, 50, 40, 30, 20, 10];
const cardTacticFine = fine => v => fine.includes(v) ? 'R' : 'N';
const CARD_TACTIC_GROUPS = Object.freeze([{
  id: 'any',
  cat: 'cond',
  sec: '標的',
  name: 'いつでも',
  tiers: [['', 'N']],
  start: [''],
  desc: 'いつも当たる'
}, {
  id: 'ko',
  cat: 'cond',
  sec: '標的',
  name: '倒せる相手',
  tiers: [['', 'N']],
  start: [''],
  desc: '出せる技で倒せる相手を標的にする'
}, {
  id: 'lowest',
  cat: 'cond',
  sec: '標的',
  name: '1番ライフの低い相手',
  tiers: [['', 'N']],
  desc: '残りライフが1番少ないモンスター'
}, {
  id: 'highest',
  cat: 'cond',
  sec: '標的',
  name: '1番ライフの高い相手',
  tiers: [['', 'N']],
  desc: '残りライフが1番多いモンスター'
}, {
  id: 'strongest',
  cat: 'cond',
  sec: '標的',
  name: '1番攻撃の強い相手',
  tiers: [['', 'R']],
  desc: 'そのモンスターが使える技の最大ダメージで見積もる(手札は見ない)'
}, {
  id: 'attacker',
  cat: 'cond',
  sec: '標的',
  name: '前の番に攻撃してきた相手',
  tiers: [['', 'R']],
  desc: '直前の相手の番に攻撃してきたモンスター'
}, {
  id: 'leader',
  cat: 'cond',
  sec: '標的',
  name: '相手のリーダー',
  tiers: [['', 'R']],
  desc: '相手が1体目に置いたモンスター'
}, {
  id: 'type',
  cat: 'cond',
  sec: '標的',
  name: '◯の相手',
  tiers: [['地上', 'N'], ['空中', 'N'], ['水中', 'N']],
  desc: 'その特徴のモンスター'
}, {
  id: 'blood',
  cat: 'cond',
  sec: '標的',
  name: '◯の相手',
  tiers: [['純血', 'N'], ['混血', 'N']],
  desc: 'その血のモンスター'
}, {
  id: 'species',
  cat: 'cond',
  sec: '標的',
  name: '種族を決めた相手',
  tiers: [['', 'R']],
  desc: '組むときに種族を1つ選ぶ(1枚で全種族)'
}, {
  id: 'foeLife',
  cat: 'cond',
  sec: 'ライフ',
  name: '相手のライフ◯%以下',
  tiers: CARD_TACTIC_LIFE.map(v => [v, cardTacticFine([80, 60, 40, 20])(v)]),
  start: [50],
  desc: 'その割合以下の相手のモンスターを標的にする'
}, {
  id: 'myLife',
  cat: 'cond',
  sec: 'ライフ',
  name: '自分のライフ◯%以下',
  tiers: CARD_TACTIC_LIFE.map(v => [v, cardTacticFine([80, 60, 40, 20])(v)]),
  desc: 'その割合以下の自分のモンスターがいる(守る相手にする)'
}, {
  id: 'myGuts',
  cat: 'cond',
  sec: 'ガッツ',
  name: '自分のガッツ◯以上',
  tiers: [1, 2, 3, 4, 5, 6, 7].map(v => [v, cardTacticFine([2, 4, 6])(v)]),
  start: [3],
  desc: '自分のガッツがその数以上'
}, {
  id: 'foeGutsLe',
  cat: 'cond',
  sec: 'ガッツ',
  name: '相手のガッツ◯以下',
  tiers: [0, 1, 2, 3, 4].map(v => [v, cardTacticFine([1, 3])(v)]),
  desc: '相手のガッツがその数以下'
}, {
  id: 'foeGutsGe',
  cat: 'cond',
  sec: 'ガッツ',
  name: '相手のガッツ◯以上',
  tiers: [3, 4, 5, 6, 7].map(v => [v, cardTacticFine([4, 6])(v)]),
  desc: '相手のガッツがその数以上(大技に備える)'
}, {
  id: 'myHand',
  cat: 'cond',
  sec: '手札・山札',
  name: '自分の手札◯枚以上',
  tiers: [2, 3, 4, 5].map(v => [v, cardTacticFine([2, 4])(v)]),
  desc: '自分の手札がその数以上'
}, {
  id: 'foeHandGe',
  cat: 'cond',
  sec: '手札・山札',
  name: '相手の手札◯枚以上',
  tiers: [2, 3, 4, 5].map(v => [v, cardTacticFine([2, 4])(v)]),
  desc: '相手の手札がその数以上'
}, {
  id: 'foeHandLe',
  cat: 'cond',
  sec: '手札・山札',
  name: '相手の手札◯枚以下',
  tiers: [0, 1, 2].map(v => [v, cardTacticFine([1])(v)]),
  desc: '相手の手札がその数以下'
}, {
  id: 'myDeck',
  cat: 'cond',
  sec: '手札・山札',
  name: '自分の山札◯枚以下',
  tiers: [30, 20, 10, 5].map(v => [v, cardTacticFine([20, 5])(v)]),
  desc: '自分の山札がその数以下'
}, {
  id: 'foeDeck',
  cat: 'cond',
  sec: '手札・山札',
  name: '相手の山札◯枚以下',
  tiers: [30, 20, 10, 5].map(v => [v, cardTacticFine([20, 5])(v)]),
  desc: '相手の山札がその数以下'
}, {
  id: 'guardN',
  cat: 'cond',
  sec: '手札の中身',
  name: '手札に守りカード◯枚以上',
  tiers: [1, 2, 3].map(v => [v, cardTacticFine([3])(v)]),
  desc: '回避・防御のカードがその数以上'
}, {
  id: 'guardKind',
  cat: 'cond',
  sec: '手札の中身',
  name: '手札に◯がある',
  tiers: [['回避', 'N'], ['防御', 'N']],
  desc: 'その種類の守りカードがある'
}, {
  id: 'bigInHand',
  cat: 'cond',
  sec: '手札の中身',
  name: '手札に大技がある',
  tiers: [['', 'N']],
  desc: 'ガッツ4以上の攻撃のカードがある'
}, {
  id: 'areaInHand',
  cat: 'cond',
  sec: '手札の中身',
  name: '手札に全体攻撃がある',
  tiers: [['', 'R']],
  desc: '全員に当たる技がある'
}, {
  id: 'breederInHand',
  cat: 'cond',
  sec: '手札の中身',
  name: '手札にブリーダーのカードがある',
  tiers: [['', 'N']],
  desc: 'ブリーダーのカードがある'
}, {
  id: 'turnLe',
  cat: 'cond',
  sec: '番',
  name: '◯番目まで',
  tiers: [1, 2, 3, 5].map(v => [v, cardTacticFine([2])(v)]),
  desc: '自分の番がその回数まで'
}, {
  id: 'turnGe',
  cat: 'cond',
  sec: '番',
  name: '◯番目から',
  tiers: [5, 8, 10, 15].map(v => [v, cardTacticFine([10])(v)]),
  desc: '自分の番がその回数から'
}, {
  id: 'myAlive',
  cat: 'cond',
  sec: '場',
  name: '自分の場が◯体',
  tiers: [[1, 'R'], [2, 'N'], [3, 'N']],
  desc: '自分の場に残っている数'
}, {
  id: 'foeAlive',
  cat: 'cond',
  sec: '場',
  name: '相手の場が◯体',
  tiers: [[1, 'R'], [2, 'N'], [3, 'N']],
  desc: '相手の場に残っている数'
}, {
  id: 'koDiff',
  cat: 'cond',
  sec: '場',
  name: '倒した数で◯ている',
  tiers: [['勝っ', 'N'], ['負け', 'N']],
  desc: '倒した数と倒された数をくらべる'
}, {
  id: 'foeStun',
  cat: 'cond',
  sec: '状態',
  name: '攻撃できない相手',
  tiers: [['', 'R']],
  desc: '封じられて次の番に攻撃できない相手のモンスター'
}, {
  id: 'myStun',
  cat: 'cond',
  sec: '状態',
  name: '攻撃できない味方',
  tiers: [['', 'N']],
  desc: '封じられている自分のモンスターがいる'
}, {
  id: 'foeCharge',
  cat: 'cond',
  sec: '状態',
  name: '溜めている相手',
  tiers: [['', 'R']],
  desc: '次の技が何倍にもなる相手のモンスター'
}, {
  id: 'foeAir',
  cat: 'cond',
  sec: '状態',
  name: '空中に上がった相手',
  tiers: [['', 'N']],
  desc: 'いま空中になっている子(もとは地上・水中)'
}, {
  id: 'field',
  cat: 'cond',
  sec: '状態',
  name: '場に◯全体カードがある',
  tiers: [['自分の', 'N'], ['相手の', 'N']],
  desc: 'だれが出した全体カードが場にあるか'
}, {
  id: 'foeBig',
  cat: 'cond',
  sec: '状態',
  name: '相手が大技を構えている',
  tiers: [['', 'SR']],
  desc: '相手のガッツと使える技から、大技を撃てそうと見積もる'
}, {
  id: 'myHandLe',
  cat: 'cond',
  sec: 'ブリーダー向き',
  name: '自分の手札◯枚以下',
  tiers: [0, 1, 2].map(v => [v, 'N']),
  desc: '自分の手札がその数以下'
}, {
  id: 'breederN',
  cat: 'cond',
  sec: 'ブリーダー向き',
  name: '手札にブリーダーのカード2枚以上',
  tiers: [['', 'R']],
  desc: 'ブリーダーのカードが2枚以上ある'
}, {
  id: 'breederUnused',
  cat: 'cond',
  sec: 'ブリーダー向き',
  name: 'この番まだブリーダーのカードを使っていない',
  tiers: [['', 'N']],
  desc: 'この番に、まだブリーダーのカードを出していない'
}, {
  id: 'myGutsLe',
  cat: 'cond',
  sec: 'ブリーダー向き',
  name: '自分のガッツ◯以下',
  tiers: [0, 1, 2, 3].map(v => [v, 'N']),
  desc: '自分のガッツがその数以下'
}, {
  id: 'myDiscard',
  cat: 'cond',
  sec: 'ブリーダー向き',
  name: '捨て札◯枚以上',
  tiers: [[10, 'N'], [20, 'R']],
  desc: '自分の捨て札がその数以上'
}, {
  id: 'myKo',
  cat: 'cond',
  sec: 'ブリーダー向き',
  name: '倒れた味方がいる',
  tiers: [['', 'N']],
  desc: '自分のモンスターが1体でも倒れている'
}, {
  id: 'noField',
  cat: 'cond',
  sec: 'ブリーダー向き',
  name: '場に全体カードが無い',
  tiers: [['', 'N']],
  desc: 'どちらの全体カードも場に無い'
}, {
  id: 'selfLife',
  cat: 'cond',
  sec: 'このモンスター',
  name: 'このモンスターのライフ◯%以下',
  tiers: CARD_TACTIC_LIFE.map(v => [v, cardTacticFine([80, 60, 40, 20])(v)]),
  desc: 'その枠のモンスターのライフがその割合以下(モンスターの枠だけ)'
}, {
  id: 'selfFresh',
  cat: 'cond',
  sec: 'このモンスター',
  name: 'このモンスターがまだ攻撃していない',
  tiers: [['', 'N']],
  desc: 'この番に、その枠のモンスターがまだ攻撃していない'
}, {
  id: 'selfType',
  cat: 'cond',
  sec: 'このモンスター',
  name: 'このモンスターが◯',
  tiers: [['地上', 'N'], ['空中', 'N'], ['水中', 'N']],
  desc: 'その枠のモンスターのいまの特徴'
}, {
  id: 'selfStun',
  cat: 'cond',
  sec: 'このモンスター',
  name: 'このモンスターが攻撃できない',
  tiers: [['', 'N']],
  desc: 'その枠のモンスターが封じられている'
}, {
  id: 'selfAdv',
  cat: 'cond',
  sec: 'このモンスター',
  name: 'このモンスターが有利な相手がいる',
  tiers: [['', 'R']],
  desc: 'その枠のモンスターの手札の技が倍になる相手がいる(その相手を標的にする)'
}, {
  id: 'incoming',
  cat: 'cond',
  sec: '守るとき',
  name: '受けるダメージ◯以上',
  tiers: [[3, 'N'], [5, 'N'], [7, 'N'], [10, 'R']],
  desc: '受ける攻撃の見込みがその数以上(守るときだけ)'
}, {
  id: 'incomingKo',
  cat: 'cond',
  sec: '守るとき',
  name: '受けると倒れる',
  tiers: [['', 'N']],
  desc: '守らないと倒れる攻撃(守るときだけ)'
}, {
  id: 'incomingArea',
  cat: 'cond',
  sec: '守るとき',
  name: '全体攻撃を受けた',
  tiers: [['', 'R']],
  desc: '全員に当たる攻撃を受けている(守るときだけ)'
}, {
  id: 'tBalance',
  cat: 'base',
  sec: '基本',
  name: 'バランス型',
  tiers: [['', 'N']],
  start: [''],
  habit: 'kyuko',
  desc: 'くせの少ない打ち方(きゅこの型)'
}, {
  id: 'tAttack',
  cat: 'base',
  sec: '基本',
  name: '攻め型',
  tiers: [['', 'N']],
  habit: 'mua',
  knob: {
    guardDieOnly: true
  },
  desc: 'ためずに攻める(みゅあの型)'
}, {
  id: 'tGuard',
  cat: 'base',
  sec: '基本',
  name: '守り型',
  tiers: [['', 'N']],
  habit: 'dra',
  knob: {
    guardAll: true
  },
  desc: '守りカードを残して堅く守る(ドラの型)'
}, {
  id: 'tSave',
  cat: 'base',
  sec: '基本',
  name: '溜め型',
  tiers: [['', 'N']],
  habit: 'kiki',
  desc: 'ガッツをためて大技(ききの型)'
}, {
  id: 'tDisrupt',
  cat: 'base',
  sec: '基本',
  name: '崩し型',
  tiers: [['', 'N']],
  habit: 'momosuke',
  desc: '相手の手を崩す(ももすけの型)'
}, {
  id: 'tBig',
  cat: 'base',
  sec: '基本',
  name: '大技型',
  tiers: [['', 'R']],
  mul: {
    big: 1.6
  },
  desc: 'ダメージの大きい技を選ぶ'
}, {
  id: 'tArea',
  cat: 'base',
  sec: '基本',
  name: '全体型',
  tiers: [['', 'R']],
  mul: {
    area: 1.6
  },
  knob: {
    areaMin2: true
  },
  desc: '全体攻撃・全体カードを選ぶ'
}, {
  id: 'tFinish',
  cat: 'base',
  sec: '基本',
  name: '仕留め型',
  tiers: [['', 'R']],
  mul: {
    finish: 1.6
  },
  desc: 'あと少しで倒せるモンスターを先に狙う'
}, {
  id: 'tRush',
  cat: 'base',
  sec: '基本',
  name: '速攻型',
  tiers: [['', 'R']],
  mul: {
    attack: 1.6,
    big: 0.7
  },
  knob: {
    light: true
  },
  desc: '軽い技で手数を出す'
}, {
  id: 'tSteady',
  cat: 'base',
  sec: '基本',
  name: '堅実型',
  tiers: [['', 'R']],
  mul: {
    keepGuard: 1.3,
    saveGuts: 1.3,
    attack: 0.8
  },
  knob: {
    safe: true
  },
  desc: '守りとガッツを残して、無理をしない'
}, {
  id: 'tJam',
  cat: 'base',
  sec: '基本',
  name: 'かく乱守り型',
  tiers: [['', 'R']],
  mul: {
    disrupt: 1.3,
    keepGuard: 1.3
  },
  desc: '崩しながら守る'
}, {
  id: 'tCalm',
  cat: 'base',
  sec: '基本',
  name: '慎重型',
  tiers: [['', 'R']],
  calm: true,
  desc: '極端な打ち方をせず、損得で冷静に打つ(ほかの型の効きを半分に)'
}, {
  id: 'tFlex',
  cat: 'base',
  sec: '基本',
  name: '臨機応変型',
  tiers: [['', 'SR']],
  habit: 'atsu',
  desc: '場を見て、とどめ・全体・守り・攻めを切り替える(あつの型)'
}, {
  id: 'tMill',
  cat: 'base',
  sec: '基本',
  name: '持久型',
  tiers: [['', 'SR']],
  habit: 'sorashido',
  desc: '長引かせて、相手の山札切れで勝つ(ソラシドの型)'
}, {
  id: 'tReckless',
  cat: 'base',
  sec: '基本',
  name: '捨て身型',
  tiers: [['', 'SR']],
  mul: {
    keepGuard: 0.5,
    finish: 1.3
  },
  knob: {
    noGuardUnlessFinish: true
  },
  desc: '守らずに受けて、そのぶん倒しに行く'
}, {
  id: 'tHand',
  cat: 'base',
  sec: '基本',
  name: '手札温存型',
  tiers: [['', 'R']],
  knob: {
    keepHand: 2
  },
  desc: '手札を2枚以上残して、次の番に備える'
}, {
  id: 'tDeck',
  cat: 'base',
  sec: '基本',
  name: '山札節約型',
  tiers: [['', 'R']],
  knob: {
    noDraw: true
  },
  desc: '引くカード・山札を減らすカードを控え、山札を切らさない'
}, {
  id: 'tFocus',
  cat: 'base',
  sec: '基本',
  name: '一点集中型',
  tiers: [['', 'R']],
  knob: {
    focus: true
  },
  desc: '同じ相手を倒れるまで狙い続ける'
}, {
  id: 'tSpread',
  cat: 'base',
  sec: '基本',
  name: '分散型',
  tiers: [['', 'SR']],
  mul: {
    area: 1.4
  },
  knob: {
    spread: true
  },
  desc: '全員を少しずつ削り、最後にまとめて倒す'
}, {
  id: 'tComeback',
  cat: 'base',
  sec: '基本',
  name: '逆転型',
  tiers: [['', 'SR']],
  knob: {
    comeback: true
  },
  desc: '勝っているあいだは堅く、負けたら捨て身で攻める'
}, {
  id: 'atk',
  cat: 'monster',
  sec: '攻撃',
  phase: 'attack',
  name: '攻める',
  tiers: [['', 'N']],
  start: [''],
  desc: '点数が1番高い攻撃'
}, {
  id: 'kind',
  cat: 'monster',
  sec: '攻撃',
  phase: 'attack',
  name: '◯の技を出す',
  tiers: [['ちから', 'N'], ['かしこさ', 'N'], ['特殊', 'N']],
  desc: 'その種類の技を出す'
}, {
  id: 'cost',
  cat: 'monster',
  sec: '攻撃',
  phase: 'attack',
  name: '◯を出す',
  tiers: [['軽い技(ガッツ0〜1)', 'N'], ['中くらいの技(2〜3)', 'N'], ['大技(4以上)', 'N']],
  start: ['大技(4以上)'],
  desc: '払うガッツで選ぶ'
}, {
  id: 'reach',
  cat: 'monster',
  sec: '攻撃',
  phase: 'attack',
  name: '◯を出す',
  tiers: [['全体攻撃', 'R'], ['単体攻撃', 'N']],
  desc: '全員に当たる技か、1体に当てる技か'
}, {
  id: 'eff',
  cat: 'monster',
  sec: '攻撃',
  phase: 'attack',
  name: '「◯」の技を出す',
  tiers: [['回避されない', 'N'], ['攻撃できなくする', 'R'], ['ガッツを減らす', 'N'], ['吸い取る', 'N'], ['2回攻撃', 'R'], ['防御で減らない', 'N'], ['回避されても半分', 'N'], ['種族に強い', 'N'], ['ダメージを割り振る', 'R'], ['2枚同時', 'N'], ['手札に戻る', 'N'], ['カード投げ', 'SR']],
  desc: 'その効き目のついた技を出す'
}, {
  id: 'attach',
  cat: 'monster',
  sec: '攻撃',
  phase: 'attack',
  name: '付けるカードを使う',
  tiers: [['', 'R']],
  desc: '技に付けるカードをいっしょに出す'
}, {
  id: 'attachKind',
  cat: 'monster',
  sec: '攻撃',
  phase: 'attack',
  name: '付けるカード: ◯',
  tiers: [['ダメージを上げる', 'N'], ['回避させない', 'R'], ['ガッツを軽くする', 'N']],
  desc: 'その効き目の付けるカードを、技にいっしょに出す'
}, {
  id: 'spe',
  cat: 'monster',
  sec: '特殊技',
  phase: 'attack',
  name: '特殊技: ◯',
  tiers: [['味方を回復', 'N'], ['引く', 'N'], ['空中になる', 'N'], ['安全になる', 'R'], ['まゆと羽化', 'R'], ['のりうつる', 'SR']],
  desc: 'その効き目の特殊技を出す'
}, {
  id: 'stance',
  cat: 'monster',
  sec: '立ち回り',
  phase: 'attack',
  name: '立ち回り: ◯',
  tiers: [['この子から攻める', 'N'], ['この子は攻撃しない', 'N'], ['ライフの多い子が先に', 'R'], ['ライフの少ない子は温存', 'R'], ['攻撃は1回だけ', 'N'], ['何回でも攻める', 'SR']],
  desc: 'その子の前に出る・下がるを決める'
}, {
  id: 'bEff',
  cat: 'breeder',
  sec: 'ブリーダーのカード',
  phase: 'attack',
  name: 'ブリーダー: ◯',
  tiers: [['回復する', 'N'], ['倒れた子を戻す', 'R'], ['攻撃できないを消す', 'N'], ['相手を攻撃できなくする', 'R'], ['相手のガッツを減らす', 'N'], ['両方のガッツを0にする', 'SR'], ['山札からガッツへ', 'N'], ['カードを引く', 'N'], ['捨て札から拾う', 'N'], ['手札を引き直す', 'N'], ['もう1回攻撃させる', 'R'], ['合体する', 'SR'], ['付ける札をただにする', 'N'], ['守りを名指しで封じる', 'R'], ['捨て札を山札に戻す', 'N'], ['小さく攻撃する', 'N']],
  desc: 'その効き目のブリーダーのカードを出す'
}, {
  id: 'fieldCard',
  cat: 'breeder',
  sec: 'ブリーダー',
  phase: 'attack',
  name: '全体カードを出す',
  tiers: [['', 'R']],
  desc: '場に残る全体カードを出す'
}, {
  id: 'fieldKind',
  cat: 'breeder',
  sec: '全体カード',
  phase: 'attack',
  name: '全体カード: ◯',
  tiers: [['ダメージを足す', 'N'], ['払うガッツを変える', 'N'], ['大きいダメージを封じる', 'R'], ['山札を削る', 'N'], ['純血のプライド', 'N'], ['技の種類を封じる', 'SR'], ['持ちょうを変える', 'R'], ['じわじわ減らす', 'N'], ['ガッツの上限', 'N'], ['出すと引く', 'N']],
  desc: 'その種類の全体カードを場に出す'
}, {
  id: 'disrupt',
  cat: 'monster',
  sec: '崩す',
  phase: 'attack',
  name: '崩し: ◯',
  tiers: [['手札を捨てさせる', 'R'], ['山札を削る', 'R'], ['ガッツを減らす', 'R'], ['番を飛ばす', 'SR']],
  desc: '相手の手を崩すカードを出す'
}, {
  id: 'guard',
  cat: 'monster',
  sec: '守り',
  phase: 'guard',
  name: '守る',
  tiers: [['', 'N']],
  start: [''],
  desc: '攻撃を受けたら守りカードで守る'
}, {
  id: 'guardFirst',
  cat: 'monster',
  sec: '守り',
  phase: 'guard',
  name: '◯を先に使う',
  tiers: [['回避', 'N'], ['防御', 'N'], ['はね返す守り', 'R'], ['半分にする守り', 'R']],
  desc: '守るとき、その種類のカードで守る'
}, {
  id: 'guardOver',
  cat: 'monster',
  sec: '守り',
  phase: 'guard',
  name: 'ダメージ◯以上だけ守る',
  tiers: [[3, 'N'], [5, 'N'], [7, 'R'], [10, 'R']],
  desc: 'その数より小さい攻撃は守らない'
}, {
  id: 'guardDie',
  cat: 'monster',
  sec: '守り',
  phase: 'guard',
  name: '倒されるときだけ守る',
  tiers: [['', 'R']],
  desc: '受けたら倒れるときだけ守る'
}, {
  id: 'cover',
  cat: 'monster',
  sec: '守り',
  phase: 'guard',
  name: '味方をかばう',
  tiers: [['', 'R']],
  desc: 'かばうカードで、味方への攻撃を受ける'
}, {
  id: 'noGuard',
  cat: 'monster',
  sec: '守り',
  phase: 'guard',
  name: '守らない',
  tiers: [['', 'R']],
  desc: '守りカードを使わず受ける(カードを残す)'
}, {
  id: 'save',
  cat: 'breeder',
  sec: 'ガッツ',
  phase: 'guts',
  name: 'ガッツをためる',
  tiers: [['', 'N']],
  start: [''],
  desc: '手札を多めにガッツへ回す'
}, {
  id: 'gutsN',
  cat: 'breeder',
  sec: 'ガッツ',
  phase: 'guts',
  name: 'ガッツを◯枚だけ置く',
  tiers: [[0, 'N'], [1, 'N'], [2, 'N'], [3, 'N']],
  desc: 'ガッツの番に置く数を決める'
}, {
  id: 'keepGuard',
  cat: 'breeder',
  sec: 'ガッツ',
  phase: 'guts',
  name: '守りカードを3枚まで残す',
  tiers: [['', 'R']],
  desc: '回避・防御は3枚までガッツにしない'
}, {
  id: 'gutsOrder',
  cat: 'breeder',
  sec: 'ガッツ',
  phase: 'guts',
  name: '◯から置く',
  tiers: [['重い札', 'N'], ['使えない札', 'N']],
  desc: 'ガッツにするカードの順を決める'
}, {
  id: 'stop',
  cat: 'breeder',
  sec: '流れ',
  phase: 'attack',
  name: '攻撃を止める',
  tiers: [['', 'N']],
  start: [''],
  desc: 'この番の攻撃をここで終える'
}, {
  id: 'charge',
  cat: 'monster',
  sec: '流れ',
  phase: 'attack',
  name: '溜め技を使う',
  tiers: [['', 'R']],
  desc: '次の技を何倍にするカードを先に使う'
}, {
  id: 'chargeKind',
  cat: 'monster',
  sec: '流れ',
  phase: 'attack',
  name: '溜め: ◯',
  tiers: [['怒り', 'R'], ['次の番の技を倍', 'R']],
  desc: 'その溜めのカードを先に使う'
}, {
  id: 'ace',
  cat: 'breeder',
  sec: '特別',
  phase: 'attack',
  name: '切り札を出す',
  tiers: [['', 'SR']],
  desc: '登録した切り札を、手にあれば先に出す'
}, {
  id: 'holdBreeder',
  cat: 'breeder',
  sec: '流れ',
  phase: 'attack',
  name: 'ブリーダーのカードを温存する',
  tiers: [['', 'N']],
  desc: 'この番はブリーダーのカードを出さない(当たればそれ以外で打つ)'
}]);
const cardTacticUpTo = (v, u = '') => Number(v) === 0 ? `0${u}` : `${v}${u}以下`;
const CARD_TACTIC_TEXT = Object.freeze({
  any: () => ['いつでも', 'いつでも当てはまる。組み合わせたカードを、使えるときはいつも使う'],
  ko: () => ['倒せる相手がいる', '手札の攻撃の技(特殊技は除く)を、いまのガッツで出せば倒せる相手のモンスターがいるとき。その相手を狙う'],
  lowest: () => ['ライフが1番少ない相手', '相手の場で、残りライフ(数)が1番少ない相手を狙う'],
  highest: () => ['ライフが1番多い相手', '相手の場で、残りライフ(数)が1番多い相手を狙う'],
  strongest: () => ['攻撃が1番強い相手', '相手のモンスターのうち、使える技の最大ダメージが1番大きい相手を狙う(手札は見ない)'],
  attacker: () => ['前のターンに攻撃してきた相手', '直前の相手のターンに攻撃してきた相手のモンスターを狙う'],
  leader: () => ['相手のリーダー', '相手が1体目(左)に置いたモンスターが残っていれば、それを狙う'],
  type: v => [`${v}の相手`, `いま${v}にいる相手のモンスターを狙う`],
  blood: v => [`${v}の相手`, `${v}の相手のモンスターを狙う`],
  species: () => ['決めた種族の相手', '組むときに選んだ種族の、相手のモンスターを狙う(混血は、もとの種族でも当てはまる)'],
  foeLife: v => [`相手のライフ${v}%以下`, `残りライフが最大の${v}%以下になっている相手のモンスターがいるとき。その相手を狙う`],
  myLife: v => [`味方のライフ${v}%以下`, `残りライフが最大の${v}%以下の自分のモンスターがいるとき。守るカードと組むと、そのモンスターが狙われたときだけ守る`],
  myGuts: v => [`自分のガッツ${v}以上`, `自分のガッツが${v}以上のとき`],
  foeGutsLe: v => [`相手のガッツ${cardTacticUpTo(v)}`, `相手のガッツが${cardTacticUpTo(v)}のとき`],
  foeGutsGe: v => [`相手のガッツ${v}以上`, `相手のガッツが${v}以上のとき(大技が来るのに備える)`],
  myHand: v => [`自分の手札${v}枚以上`, `自分の手札が${v}枚以上のとき`],
  foeHandGe: v => [`相手の手札${v}枚以上`, `相手の手札が${v}枚以上のとき`],
  foeHandLe: v => [`相手の手札${cardTacticUpTo(v, '枚')}`, `相手の手札が${cardTacticUpTo(v, '枚')}のとき`],
  myDeck: v => [`自分の山札${v}枚以下`, `自分の山札の残りが${v}枚以下のとき`],
  foeDeck: v => [`相手の山札${v}枚以下`, `相手の山札の残りが${v}枚以下のとき`],
  guardN: v => [`手札に守りのカード${v}枚以上`, `手札に回避・防御のカードが合わせて${v}枚以上あるとき`],
  guardKind: v => [`手札に${v}のカードがある`, `手札に${v}のカードが1枚以上あるとき`],
  bigInHand: () => ['手札に大技がある', '手札に、払うガッツが4以上の攻撃のカードがあるとき'],
  areaInHand: () => ['手札に全体攻撃がある', '手札に、相手の全員に当たる攻撃のカードがあるとき'],
  breederInHand: () => ['手札にブリーダーのカードがある', '手札にブリーダーのカードが1枚以上あるとき'],
  turnLe: v => Number(v) === 1 ? ['自分の1ターン目', '自分の1回目のターンのとき'] : [`自分の${v}ターン目まで`, `自分のターンが1回目から${v}回目までのとき`],
  turnGe: v => [`自分の${v}ターン目から`, `自分のターンが${v}回目以降のとき`],
  myAlive: v => [`味方が残り${v}体`, `倒れていない自分のモンスターがちょうど${v}体のとき`],
  foeAlive: v => [`相手が残り${v}体`, `倒れていない相手のモンスターがちょうど${v}体のとき`],
  koDiff: v => [v === '勝っ' ? '倒した数で勝っている' : '倒した数で負けている', v === '勝っ' ? '倒した相手の数が、倒された味方の数より多いとき' : '倒された味方の数が、倒した相手の数より多いとき'],
  foeStun: () => ['攻撃できない相手', '「攻撃できない」になっていて、次のターンに攻撃してこない相手のモンスターを狙う'],
  myStun: () => ['攻撃できない味方がいる', '「攻撃できない」になっている自分のモンスターがいるとき'],
  foeCharge: () => ['溜めている相手', '溜め技を使っていて、次の技のダメージが何倍にもなる相手のモンスターを狙う'],
  foeAir: () => ['空中に上がった相手', 'もとは地上・水中なのに、いま空中になっている相手のモンスターを狙う'],
  field: v => [`場に${v}全体カードがある`, `場に、${v === '自分の' ? '自分' : '相手'}が出した全体カードが残っているとき`],
  foeBig: () => ['相手が大技を撃てそう', '相手のガッツが4以上で手札があり、相手のモンスターの大技(払うガッツ4以上)を、次のターンにガッツが1増えれば出せるとき'],
  myHandLe: v => [`自分の手札${cardTacticUpTo(v, '枚')}`, `自分の手札が${cardTacticUpTo(v, '枚')}のとき`],
  breederN: () => ['手札にブリーダーのカード2枚以上', '手札にブリーダーのカードが2枚以上あるとき'],
  breederUnused: () => ['このターンまだブリーダーのカードを出していない', 'このターンに、まだブリーダーのカードを出していないとき'],
  myGutsLe: v => [`自分のガッツ${cardTacticUpTo(v)}`, `自分のガッツが${cardTacticUpTo(v)}のとき`],
  myDiscard: v => [`自分の捨て札${v}枚以上`, `自分の捨て札が${v}枚以上のとき`],
  myKo: () => ['倒れた味方がいる', '自分のモンスターが1体でも倒れているとき'],
  noField: () => ['場に全体カードが無い', '自分の全体カードも相手の全体カードも、場に無いとき'],
  selfLife: v => [`このモンスターのライフ${v}%以下`, `このカードを入れたモンスターの残りライフが最大の${v}%以下のとき(モンスターの枠に入れたときだけ当てはまる)`],
  selfFresh: () => ['このモンスターがこのターンまだ攻撃していない', 'このカードを入れたモンスターが、このターンにまだ攻撃していないとき(モンスターの枠に入れたときだけ)'],
  selfType: v => [`このモンスターがいま${v}`, `このカードを入れたモンスターが、いま${v}にいるとき(モンスターの枠に入れたときだけ)`],
  selfStun: () => ['このモンスターが攻撃できない', 'このカードを入れたモンスターが「攻撃できない」になっているとき(モンスターの枠に入れたときだけ)'],
  selfAdv: () => ['このモンスターが得意な相手', 'このカードを入れたモンスターが出せる手札の技に、相手の特徴(地上・空中・水中)でダメージが倍になるものがあるとき。その相手を狙う(モンスターの枠に入れたときだけ)'],
  incoming: v => [`受けるダメージ${v}以上`, `攻撃を受けたとき、受けるダメージの見込みが${v}以上なら(守るかどうかを決めるときだけ見る)`],
  incomingKo: () => ['受けると倒れる', '攻撃を受けたとき、守らないと倒れるなら(守るかどうかを決めるときだけ見る)'],
  incomingArea: () => ['全体攻撃を受けた', '受けた攻撃が、全員に当たる攻撃なら(守るかどうかを決めるときだけ見る)'],
  tBalance: () => ['バランス型', '攻め・守り・ガッツ・大技・崩し・全体を同じくらいに見て、1番得になるカードを出す。とどめだけ少し優先する'],
  tAttack: () => ['攻め型', '攻撃をふだんの1.5倍選びやすくする。ガッツはためず、守りのカードも手札に残さない。守るのは、受けると倒れるときだけ'],
  tGuard: () => ['守り型', '守りのカードを手札に残しやすく(ふだんの1.5倍)、攻撃は控えめ(0.7倍)にする。攻撃を受けたら、守れるときはいつも守る(守っても倒れるのが変わらないときは除く)'],
  tSave: () => ['溜め型', 'ガッツを多めにため(ふだんの1.6倍)、大技を選びやすくする(1.8倍)'],
  tDisrupt: () => ['崩し型', '相手の手札・山札・ガッツを減らすカードを選びやすくする(ふだんの1.8倍)'],
  tBig: () => ['大技型', 'ダメージの大きい技を選びやすくする(ふだんの1.6倍)'],
  tArea: () => ['全体型', '全員に当たる攻撃・全体カードを選びやすくする(ふだんの1.6倍)。相手が1体だけのときは全体攻撃を出さない'],
  tFinish: () => ['仕留め型', 'あと少しで倒せる相手への攻撃を選びやすくする(ふだんの1.6倍)'],
  tRush: () => ['速攻型', '攻撃を選びやすく(ふだんの1.6倍)、大技は控えめ(0.7倍)にする。払うガッツが2以上の技は出さない。守るときも、払うガッツが1以下の守りのカードだけ使う'],
  tSteady: () => ['堅実型', '守りのカードとガッツを残しやすく(ふだんの1.3倍)、攻撃は控えめ(0.8倍)にする。自分も傷つく技は出さない'],
  tJam: () => ['かく乱守り型', '相手を崩すカードを選びやすく(ふだんの1.3倍)、守りのカードも手札に残しやすく(1.3倍)する'],
  tCalm: () => ['慎重型', 'いっしょに入れたほかの基本カードの効き目を半分にして、極端な戦い方をしない'],
  tFlex: () => ['臨機応変型', 'ターンごとに場を見て、とどめ・全体攻撃・守り・攻めのどれか1つを強くする'],
  tMill: () => ['持久型', '相手の山札を削る・相手に引かせる・ガッツを山札へ戻すカードを選びやすくして、相手の山札切れで勝ちを狙う'],
  tReckless: () => ['捨て身型', '守りのカードを手札に残さず(ふだんの0.5倍)、とどめを選びやすくする(1.3倍)。受けると倒れるとき以外は守らない'],
  tHand: () => ['手札を残す型', '出したあとに手札が2枚以上残るときだけカードを出す。ターンの終わりに手札をガッツにするときも、2枚は手札に残す'],
  tDeck: () => ['山札節約型', 'カードを引く・山札からガッツへ・手札を引き直す・相手に引かせるカードは出さない'],
  tFocus: () => ['一点集中型', 'ライフの割合が1番低い相手への攻撃を優先して、倒れるまで同じ相手を狙う'],
  tSpread: () => ['分散型', '全体攻撃を選びやすくし(ふだんの1.4倍)、ライフが1番多い相手への攻撃を優先する'],
  tComeback: () => ['逆転型', '倒された数で負けている、または味方のライフの合計が半分以下なら、捨て身で戦う(守り0.5倍・とどめ・大技・全体1.3倍)。それ以外は堅く戦う(守り・ガッツ1.2倍)'],
  atk: () => ['1番得な攻撃', 'このモンスターが出せる攻撃のうち、ダメージ・とどめ・払うガッツを見て、1番得な攻撃をする'],
  kind: v => [`${v}の技で攻撃`, `このモンスターの${v}の技のうち、1番得な技で攻撃する`],
  cost: v => {
    const n = v.startsWith('軽い') ? '0〜1' : v.startsWith('中') ? '2〜3' : '4以上';
    const nm = v.startsWith('軽い') ? '軽い技' : v.startsWith('中') ? '中くらいの技' : '大技';
    return [`${nm}で攻撃`, `このモンスターの技のうち、払うガッツが${n}の技のうち、1番得なもので攻撃する`];
  },
  reach: v => [v === '全体攻撃' ? '全体攻撃で攻撃' : '1体だけに攻撃', v === '全体攻撃' ? 'このモンスターの、相手の全員に当たる技のうち、1番得な技で攻撃する' : 'このモンスターの、1体だけに当てる技のうち、1番得な技で攻撃する'],
  eff: v => {
    const d = {
      回避されない: '相手が回避できない技',
      攻撃できなくする: '当たると相手を攻撃できなくする技',
      ガッツを減らす: '当たると相手のガッツを減らす技',
      吸い取る: '相手のライフを吸い取って回復する技',
      '2回攻撃': 'もう1回攻撃できるようになる技',
      防御で減らない: '防御されてもダメージが減らない技',
      回避されても半分: '回避されても半分のダメージが入る技',
      種族に強い: '特定の特徴の相手に倍のダメージの技',
      ダメージを割り振る: 'ダメージを相手の何体かに割り振る技',
      '2枚同時': '2枚組でいっしょに出す技',
      手札に戻る: '当たると手札に戻ってくる技',
      カード投げ: 'カードを投げてダメージを足す技'
    }[v];
    return [`「${v}」の技で攻撃`, `このモンスターの、${d}のうち、1番得な技で攻撃する`];
  },
  attach: () => ['付けるカードといっしょに攻撃', '技に付けるカードをいっしょに出す攻撃のうち、1番得なものを出す'],
  attachKind: v => [`付けるカード(${v})といっしょに攻撃`, `「${v}」の付けるカードをいっしょに出す攻撃のうち、1番得なものを出す`],
  spe: v => {
    const d = {
      味方を回復: '味方のライフを回復する',
      引く: 'カードを引く',
      空中になる: '空中に上がる',
      安全になる: '次の攻撃を受けなくなる',
      まゆと羽化: 'まゆになる・羽化する',
      のりうつる: '相手にのりうつる'
    }[v];
    return [`特殊技で${d}`, `このモンスターの特殊技のうち、${d}技を出す`];
  },
  stance: v => ({
    この子から攻める: ['このモンスターから攻める', '当てはまったら、このモンスターで、1番得な攻撃をする'],
    この子は攻撃しない: ['このモンスターは攻撃しない', '当てはまったら、このターンはこのモンスターに攻撃させない(このあとの戦術カード・基本カードでも攻撃させない)'],
    ライフの多い子が先に: ['1番元気なら攻める', 'このモンスターが味方の中で1番ライフが多いときだけ、このモンスターで、1番得な攻撃をする'],
    ライフの少ない子は温存: ['1番弱っていたら休む', '味方が2体以上いて、このモンスターのライフが1番少ないときは、このターンは攻撃させない(休ませる)'],
    攻撃は1回だけ: ['攻撃は1回だけ', 'このターンにまだ攻撃していなければ攻撃する。1回攻撃したら、このターンはもう攻撃させない'],
    何回でも攻める: ['何回でも攻める', '少し損な攻撃でも出して、このモンスターで攻撃を続ける']
  })[v],
  disrupt: v => ({
    手札を捨てさせる: ['相手の手札を捨てさせる', '相手の手札を捨てさせる・山札の下へ戻すカードを使う'],
    山札を削る: ['相手の山札を削る', '相手の山札を削るカードを使う'],
    ガッツを減らす: ['相手のガッツを減らす', '相手のガッツを減らす・0にするカードを使う'],
    番を飛ばす: ['相手のターンを飛ばす', '相手の次のターンを飛ばすカードを使う']
  })[v],
  guard: () => ['守る', 'このモンスターが攻撃を受けたら、手札の守りのカードで1番良い守り方をする。守っても倒れるのが変わらないときは、守らずに受ける'],
  guardFirst: v => [`${v}で守る`, `このモンスターが攻撃を受けたら、${v === '回避' || v === '防御' ? v + 'のカード' : '「' + v + '」のカード'}だけで守る(そのカードが無ければ、次の戦術カードへ進む)。守っても倒れるのが変わらないときは、守らずに受ける`],
  guardOver: v => [`ダメージ${v}以上だけ守る`, `このモンスターが攻撃を受けたとき、受けるダメージの見込みが${v}より小さければ守らずに受ける。${v}以上なら守る`],
  guardDie: () => ['倒れるときだけ守る', 'このモンスターが攻撃を受けたとき、受けても倒れなければ守らずに受ける。倒れるときだけ守る。守っても倒れるのが変わらないときは、守らずに受ける'],
  cover: () => ['かばうカードで守る', 'このモンスターが攻撃を受けたら、かばう・身代わりのカードで守る。守っても倒れるのが変わらないときは、守らずに受ける'],
  noGuard: () => ['守らない', 'このモンスターが攻撃を受けても、守りのカードを使わずに受ける(守りのカードは手札に残す)'],
  charge: () => ['溜め技を使う', '次の技のダメージを何倍にもするカード(溜め・怒り・次のターンの技を倍)を使う'],
  chargeKind: v => (w => [`溜め(${w})を使う`, `「${w}」の溜めのカードを使う`])(v === '次の番の技を倍' ? '次のターンの技を倍' : v),
  bEff: v => {
    const d = {
      回復する: '味方を回復する',
      倒れた子を戻す: '倒れたモンスターを場に戻す',
      攻撃できないを消す: '味方の「攻撃できない」を消す',
      相手を攻撃できなくする: '相手のモンスターを攻撃できなくする',
      相手のガッツを減らす: '相手のガッツを減らす',
      両方のガッツを0にする: '両方のガッツを0にする',
      山札からガッツへ: '山札からガッツを増やす',
      カードを引く: 'カードを引く',
      捨て札から拾う: '捨て札からカードを拾う',
      手札を引き直す: '手札を引き直す',
      もう1回攻撃させる: '味方にもう1回攻撃させる',
      合体する: 'モンスターを合体させる',
      付ける札をただにする: '付けるカードの払うガッツを0にする',
      守りを名指しで封じる: '相手の守りを名指しで封じる',
      捨て札を山札に戻す: 'ガッツを山札に戻して切り直す',
      小さく攻撃する: '相手にダメージを与える'
    }[v];
    return [`ブリーダー: ${d}`, `手札のブリーダーのカードのうち、${d}カードを出す`];
  },
  fieldCard: () => ['全体カードを出す', '手札の全体カード(場に残るカード)を出す'],
  fieldKind: v => [`全体カード: ${v}`, `手札の全体カードのうち、「${v}」の全体カードを場に出す`],
  save: () => ['ガッツを多めにためる', 'ターンの終わりに、ふだんより多くの手札をガッツにする'],
  gutsN: v => Number(v) === 0 ? ['手札をガッツにしない', 'ターンの終わりに、手札をガッツにしない。ただし、手札が5枚いっぱいで、そのターンに攻撃もブリーダーのカードも出せなかったときは、守りのカード2枚と切り札、ほかに1枚だけ手札に残して、残りをガッツにする(手札が動かなくなるのを防ぐ)'] : [`手札を${v}枚ガッツにする`, `ターンの終わりに、手札を${v}枚だけガッツにする`],
  keepGuard: () => ['守りのカードを3枚まで残す', 'ターンの終わりに手札をガッツにするとき、回避・防御のカードは3枚まで手札に残す(4枚目からはふだんどおりガッツにする)。手札が5枚いっぱいで、そのターンに攻撃もブリーダーのカードも出せなかったときは、守りのカード3枚と切り札、ほかに1枚だけ手札に残して、残りをガッツにする'],
  gutsOrder: v => [v === '重い札' ? '重いカードから先にガッツにする' : '使えないカードから先にガッツにする', v === '重い札' ? 'ガッツにする枚数はふだんどおり。払うガッツの多いカードから先にガッツにする' : 'ガッツにする枚数はふだんどおり。場のモンスターが使えないカードから先にガッツにする'],
  stop: () => ['このターンの攻撃をやめる', '当てはまったら、このターンはここで攻撃を終える'],
  ace: () => ['切り札を出す', '登録で選んだ切り札が手札にあれば、先に出す'],
  holdBreeder: () => ['ブリーダーのカードを出さない', '当てはまったら、このターンはブリーダーのカード(全体カードも)を出さない。ほかのカードはふだんどおり出す']
});
const cardTacticPct = v => v === 50 ? '半分' : `${v / 10}割`;
const CARD_TACTIC_LINE = Object.freeze({
  any: () => 'いつでも(ほかの条件なしで、いつも)',
  ko: () => 'いまの手札とガッツで倒せる相手がいるとき(その相手を狙う)',
  lowest: () => 'ライフが1番少ない相手を狙うとき',
  highest: () => 'ライフが1番多い相手を狙うとき',
  strongest: () => '1番強い技をもつ相手を狙うとき',
  attacker: () => '前のターンに攻撃してきた相手を狙うとき',
  leader: () => '相手のリーダー(1体目)が残っているとき(その相手を狙う)',
  type: v => `${v}にいる相手がいるとき(その相手を狙う)`,
  blood: v => `${v}の相手がいるとき(その相手を狙う)`,
  species: () => '決めた種族の相手がいるとき(その相手を狙う)',
  foeLife: v => `ライフが${cardTacticPct(v)}以下の相手がいるとき(その相手を狙う)`,
  myLife: v => `ライフが${cardTacticPct(v)}以下の味方がいるとき(守るカードと組むと、その味方を守る)`,
  myGuts: v => `自分のガッツが${v}以上たまっているとき`,
  foeGutsLe: v => Number(v) === 0 ? '相手のガッツが0のとき' : `相手のガッツが${v}以下しかないとき`,
  foeGutsGe: v => `相手のガッツが${v}以上たまっているとき`,
  myHand: v => `自分の手札が${v}枚以上あるとき`,
  foeHandGe: v => `相手の手札が${v}枚以上あるとき`,
  foeHandLe: v => Number(v) === 0 ? '相手の手札が0枚のとき' : `相手の手札が${v}枚以下しかないとき`,
  myDeck: v => `自分の山札が残り${v}枚以下のとき`,
  foeDeck: v => `相手の山札が残り${v}枚以下のとき`,
  guardN: v => `手札に守りのカードが${v}枚以上あるとき`,
  guardKind: v => `手札に${v}のカードがあるとき`,
  bigInHand: () => '手札に大技(ガッツ4以上)があるとき',
  areaInHand: () => '手札に全体攻撃があるとき',
  breederInHand: () => '手札にブリーダーのカードがあるとき',
  turnLe: v => Number(v) === 1 ? '自分の1ターン目のとき(初めのうち)' : `自分の${v}ターン目までのとき(初めのうち)`,
  turnGe: v => `自分の${v}ターン目からのとき(終わりのほう)`,
  myAlive: v => `味方が残り${v}体のとき`,
  foeAlive: v => `相手が残り${v}体のとき`,
  koDiff: v => v === '勝っ' ? '倒した数で勝っているとき' : '倒した数で負けているとき',
  foeStun: () => '攻撃できない相手がいるとき(その相手を狙う)',
  myStun: () => '攻撃できない味方がいるとき',
  foeCharge: () => '溜めている相手がいるとき(その相手を狙う)',
  foeAir: () => '空中に上がった相手がいるとき(その相手を狙う)',
  field: v => `場に${v}全体カードがあるとき`,
  foeBig: () => '相手の大技が来そうなとき',
  myHandLe: v => Number(v) === 0 ? '自分の手札が0枚のとき' : `自分の手札が${v}枚以下しかないとき`,
  breederN: () => '手札にブリーダーのカードが2枚以上あるとき',
  breederUnused: () => 'このターン、まだブリーダーのカードを出していないとき',
  myGutsLe: v => Number(v) === 0 ? '自分のガッツが0のとき' : `自分のガッツが${v}以下しかないとき`,
  myDiscard: v => `自分の捨て札が${v}枚以上たまったとき`,
  myKo: () => '倒れた味方がいるとき',
  noField: () => '場に全体カードが1枚も無いとき',
  selfLife: v => `このモンスターのライフが${cardTacticPct(v)}以下のとき`,
  selfFresh: () => 'このモンスターが、このターンまだ攻撃していないとき',
  selfType: v => `このモンスターがいま${v}にいるとき`,
  selfStun: () => 'このモンスターが攻撃できないとき',
  selfAdv: () => 'このモンスターの得意な相手がいるとき(ダメージが倍になる相手を狙う)',
  incoming: v => `${v}ダメージ以上の攻撃を受けたとき`,
  incomingKo: () => '受けると倒れる攻撃が来たとき',
  incomingArea: () => '全体攻撃を受けたとき',
  tBalance: () => '攻めも守りも、1番得になるようにカードを出す',
  tAttack: () => 'どんどん攻撃する。守るのは倒れそうなときだけ',
  tGuard: () => '守りのカードを手札に残し、攻撃を受けたらできるだけ守る',
  tSave: () => 'ガッツを多めにためて、大技を狙う',
  tDisrupt: () => '相手の手札・山札・ガッツを減らすカードを先に使う',
  tBig: () => 'ダメージの大きい技を先に使う',
  tArea: () => '全体攻撃・全体カードを先に使う',
  tFinish: () => 'あと少しで倒せる相手から攻撃する',
  tRush: () => '軽い技でどんどん攻撃する(大技は使わない)',
  tSteady: () => '守りのカードとガッツを残して、むりせず攻撃する',
  tJam: () => '相手を崩しながら、守りのカードも手札に残す',
  tCalm: () => 'いっしょに入れた基本カードの効き目を弱めて、かたよらずに戦う',
  tFlex: () => 'ターンごとに場を見て、攻め・守り・とどめを切りかえる',
  tMill: () => '相手の山札を減らして、山札切れで勝ちを狙う',
  tReckless: () => '守らずに、とどめをねらって攻撃する',
  tHand: () => '手札がいつも2枚以上残るようにカードを出す',
  tDeck: () => '山札を減らすカードは使わずに戦う',
  tFocus: () => '同じ相手を、倒れるまで狙い続ける',
  tSpread: () => 'ライフの多い相手や全員に、ばらしてダメージを与える',
  tComeback: () => '負けているときは捨て身で、勝っているときは堅く戦う',
  atk: () => '1番良い技で攻撃する',
  kind: v => `${v}の技で攻撃する`,
  cost: v => /^軽い/.test(v) ? '軽い技(ガッツ0〜1)で攻撃する' : /^中/.test(v) ? '中くらいの技(ガッツ2〜3)で攻撃する' : '大技(ガッツ4以上)で攻撃する',
  reach: v => v === '全体攻撃' ? '全体攻撃で攻撃する' : '1体だけを狙う技で攻撃する',
  eff: v => `「${v}」の技で攻撃する`,
  attach: () => '付けるカードといっしょに攻撃する',
  attachKind: v => `「${v}」の付けるカードといっしょに攻撃する`,
  spe: v => ({
    味方を回復: '特殊技で味方を回復する',
    引く: '特殊技でカードを引く',
    空中になる: '特殊技で空中に上がる',
    安全になる: '特殊技で次の攻撃を受けなくする',
    まゆと羽化: '特殊技でまゆになる・羽化する',
    のりうつる: '特殊技でのりうつる'
  })[v] || `特殊技(${v})を使う`,
  stance: v => ({
    この子から攻める: 'このモンスターから先に攻撃する',
    この子は攻撃しない: 'このモンスターは攻撃しない',
    ライフの多い子が先に: 'このモンスターのライフが味方で1番多いとき、攻撃する',
    ライフの少ない子は温存: 'このモンスターのライフが味方で1番少ないとき、攻撃させずに休ませる',
    攻撃は1回だけ: 'このターンの攻撃は1回だけにする',
    何回でも攻める: '出せるだけ何回でも攻撃する'
  })[v] || v,
  disrupt: v => ({
    手札を捨てさせる: '相手の手札を捨てさせる',
    山札を削る: '相手の山札を減らす',
    ガッツを減らす: '相手のガッツを減らす',
    番を飛ばす: '相手のターンを飛ばす'
  })[v] || v,
  guard: () => '攻撃を受けたら、1番良い守り方で守る',
  guardFirst: v => `攻撃を受けたら、${v}のカードで守る`,
  guardOver: v => `${v}ダメージ以上の攻撃だけ守る(小さい攻撃は受ける)`,
  guardDie: () => '受けると倒れるときだけ守る',
  cover: () => 'かばう・身代わりのカードで守る',
  noGuard: () => '守らずに受ける(守りのカードは手札に残す)',
  charge: () => '溜め技で、次の技を強くする',
  chargeKind: v => `溜め(${v === '次の番の技を倍' ? '次のターンの技を倍' : v})で、次の技を強くする`,
  bEff: v => `ブリーダーのカードで${CARD_TACTIC_TEXT.bEff(v)[0].replace(/^ブリーダー: /, '')}`,
  fieldCard: () => '全体カードを場に出す',
  fieldKind: v => `全体カード「${v}」を場に出す`,
  save: () => 'ターンの終わりに、手札を多めにガッツにする',
  gutsN: v => Number(v) === 0 ? '手札をガッツにしない(何もできず手札がいっぱいのときだけ入れかえる)' : `手札を${v}枚だけガッツにする`,
  keepGuard: () => '守りのカードは3枚まで、ガッツにしないで手札に残す',
  gutsOrder: v => v === '重い札' ? '重いカードから先にガッツにする' : '使えないカードから先にガッツにする',
  stop: () => 'このターンの攻撃をやめる',
  ace: () => '切り札を先に出す',
  holdBreeder: () => 'このターンはブリーダーのカードを出さない'
});
const cardTacticTextOf = (g, v) => {
  const t = CARD_TACTIC_TEXT[g.id] ? CARD_TACTIC_TEXT[g.id](v) : null;
  return t ? {
    name: t[0],
    desc: t[1]
  } : {
    name: v === '' ? g.name : g.name.replace('◯', String(v)),
    desc: g.desc
  };
};
const cardTacticCardId = (g, v) => v === '' ? g.id : `${g.id}.${v}`;
const CARD_TACTIC_CARDS = Object.freeze(CARD_TACTIC_GROUPS.flatMap(g => g.tiers.map(([v, r]) => Object.freeze({
  id: cardTacticCardId(g, v),
  g: g.id,
  cat: g.cat,
  sec: g.sec,
  phase: g.phase || null,
  v,
  ...cardTacticTextOf(g, v),
  line: CARD_TACTIC_LINE[g.id] ? CARD_TACTIC_LINE[g.id](v) : '',
  r,
  start: (g.start || []).includes(v)
}))));
const CARD_TACTIC_BY_ID = Object.freeze(Object.fromEntries(CARD_TACTIC_CARDS.map(c => [c.id, c])));
const CARD_TACTIC_START = Object.freeze(CARD_TACTIC_CARDS.filter(c => c.start).map(c => c.id));
const CARD_TACTIC_ID_ALIAS = Object.freeze({
  'stance.このモンスターは攻撃しない': 'stance.この子は攻撃しない',
  'stance.ライフの多いモンスターが先に': 'stance.ライフの多い子が先に',
  'stance.ライフの少ないモンスターは温存': 'stance.ライフの少ない子は温存',
  'bEff.倒れたモンスターを戻す': 'bEff.倒れた子を戻す'
});
const cardTacticCanonId = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(CARD_TACTIC_ID_ALIAS, id) ? CARD_TACTIC_ID_ALIAS[id] : id;
const cardTacticOf = id0 => {
  const id = cardTacticCanonId(id0);
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(CARD_TACTIC_BY_ID, id) ? CARD_TACTIC_BY_ID[id] : null;
};
const CARD_TACTIC_FRAME_MAX = Object.freeze({
  base: 3,
  breeder: 3,
  mon: 5
});
const cardTacticNormalizeRows = (raw, cat, max) => (Array.isArray(raw) ? raw : []).map(r => {
  if (!r || typeof r !== 'object') return null;
  const c = cardTacticOf(r.c),
    a = cardTacticOf(r.a);
  if (!c || !a || c.cat !== 'cond' || a.cat !== cat) return null;
  const row = {
    c: c.id,
    a: a.id,
    on: r.on !== false
  };
  if (c.g === 'species') {
    if (typeof r.sp !== 'string' || !r.sp) return null;
    row.sp = r.sp.slice(0, 32);
  }
  return row;
}).filter(Boolean).slice(0, max);
const cardTacticNormalizeFrames = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const base = [0, 1, 2].map(i => {
    const c = cardTacticOf(Array.isArray(r.base) ? r.base[i] : null);
    return c && c.cat === 'base' ? c.id : null;
  });
  const mons = [0, 1, 2].map(i => cardTacticNormalizeRows(Array.isArray(r.mons) ? r.mons[i] : null, 'monster', CARD_TACTIC_FRAME_MAX.mon));
  return {
    base,
    breeder: cardTacticNormalizeRows(r.breeder, 'breeder', CARD_TACTIC_FRAME_MAX.breeder),
    mons
  };
};
const cardTacticFilled = frames => {
  const f = cardTacticNormalizeFrames(frames);
  return f.base.filter(Boolean).length + f.breeder.filter(x => x.on).length + f.mons.reduce((a, rows) => a + rows.filter(x => x.on).length, 0);
};
const CARD_TACTIC_SMART = Object.freeze(['expert', 'master', 'grandmaster', 'hell', 'legend']);
const CARD_TACTIC_GUARD_ONLY_CONDS = Object.freeze(['incoming', 'incomingKo', 'incomingArea']);
const CARD_TACTIC_SELF_CONDS = Object.freeze(['selfLife', 'selfFresh', 'selfType', 'selfStun', 'selfAdv']);
const CARD_TACTIC_RARE_CONDS = Object.freeze(['turnGe.15', 'myLife.10', 'foeLife.10', 'selfLife.10', 'selfStun', 'myStun', 'foeStun', 'foeCharge', 'foeAir', 'incomingArea']);
const cardTacticUncounted = frames => {
  const f = cardTacticNormalizeFrames(frames);
  const seen = new Set();
  const why = (row, where) => {
    if (!row.on) return null;
    const c = cardTacticOf(row.c),
      a = cardTacticOf(row.a);
    if (!c || !a) return '場面が合わない';
    if (CARD_TACTIC_GUARD_ONLY_CONDS.includes(c.g) && a.phase !== 'guard') return '場面が合わない';
    if (where === 'breeder' && CARD_TACTIC_SELF_CONDS.includes(c.g)) return '場面が合わない';
    if (CARD_TACTIC_RARE_CONDS.includes(c.id)) return 'ほとんど当たらない';
    const key = `${row.c}|${row.a}|${row.sp || ''}`;
    if (seen.has(key)) return '同じものが入っている';
    seen.add(key);
    return null;
  };
  return {
    breeder: f.breeder.map(r => why(r, 'breeder')),
    mons: f.mons.map(rows => rows.map(r => why(r, 'mon')))
  };
};
const cardTacticCountedRows = frames => {
  const f = cardTacticNormalizeFrames(frames);
  const u = cardTacticUncounted(f);
  return f.breeder.filter((r, i) => r.on && !u.breeder[i]).length + f.mons.reduce((a, rows, mi) => a + rows.filter((r, i) => r.on && !u.mons[mi][i]).length, 0);
};
const cardTacticSmartLevel = frames => {
  const f = cardTacticNormalizeFrames(frames);
  const base = f.base.filter(Boolean).length;
  const rows = cardTacticCountedRows(f);
  if (base >= 3 && rows >= 10) return 'legend';
  if (base >= 2 && rows >= 9) return 'hell';
  if (base >= 2 && rows >= 6) return 'grandmaster';
  if (base >= 2 || rows >= 4) return 'master';
  return 'expert';
};
const cardTacticPackFrames = frames => {
  const f = cardTacticNormalizeFrames(frames);
  const row = x => x.sp ? [x.c, x.a, x.on ? 1 : 0, x.sp] : [x.c, x.a, x.on ? 1 : 0];
  return {
    b: f.base,
    r: f.breeder.map(row),
    m: f.mons.map(rows => rows.map(row))
  };
};
const cardTacticUnpackFrames = v => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const row = x => Array.isArray(x) ? {
    c: x[0],
    a: x[1],
    on: x[2] !== 0,
    ...(typeof x[3] === 'string' ? {
      sp: x[3]
    } : {})
  } : null;
  return cardTacticNormalizeFrames({
    base: r.b,
    breeder: (Array.isArray(r.r) ? r.r : []).map(row),
    mons: (Array.isArray(r.m) ? r.m : []).map(rows => Array.isArray(rows) ? rows.map(row) : [])
  });
};
const cardTacticRandomAct = (db, st, policy, rand = Math.random) => {
  if (st.pending) return rand() < 0.5 ? {
    type: 'pass'
  } : cardAiChooseGuard(db, st, policy, rand, {
    force: true,
    only: () => rand() < 0.5
  });
  if (st.phase === 'guts') {
    const hand = st.players[st.active].hand;
    return {
      type: 'guts',
      hand: hand.map((_, i) => i).filter(() => rand() < 0.4).slice(0, cardAiGutsCap(st.players[st.active]))
    };
  }
  const opts = cardAiAttackChoices(db, st, policy);
  if (!opts.length || rand() < 0.2) return {
    type: 'endAttacks'
  };
  return cardAiFillBind(db, st, opts[Math.floor(rand() * opts.length)], policy);
};
const CARD_TACTIC_DIMS = Object.freeze(['attack', 'keepGuard', 'saveGuts', 'big', 'disrupt', 'area', 'finish']);
const CARD_TACTIC_SUB_W = 1 / 3;
const cardTacticSameAsHabit = (c, habitId) => !!habitId && !!c && (CARD_TACTIC_GROUPS.find(x => x.id === c.g) || {}).habit === habitId;
const CARD_TACTIC_ROW_LOSS_MAX = 2;
const cardTacticPresetOf = card => {
  const g = CARD_TACTIC_GROUPS.find(x => x.id === card.g) || {};
  if (g.habit) return {
    ...(CARD_AI_HABITS[g.habit] || {})
  };
  if (g.mul) return {
    ...g.mul
  };
  return {};
};
const cardTacticHabitOf = (base, st = null, p = 0, mainHabit = null, when = null, onHabit = false, habitId = null) => {
  const subW = i => st && Array.isArray(when) && typeof when[i] === 'string' && typeof cardAiTacticWhenHit === 'function' && cardAiTacticWhenHit(when[i], st, p) ? 1 : CARD_TACTIC_SUB_W;
  const list = (Array.isArray(base) ? base : []).map((id, i) => ({
    c: cardTacticOf(id),
    w: i === 0 ? 1 : subW(i),
    main: i === 0
  })).filter(x => x.c && x.c.cat === 'base');
  if (!list.length) return null;
  const h = Object.fromEntries(CARD_TACTIC_DIMS.map(d => [d, mainHabit && Number.isFinite(mainHabit[d]) ? mainHabit[d] : 1]));
  if (mainHabit && mainHabit.flex) h.flex = true;
  if (mainHabit && mainHabit.mill) h.mill = mainHabit.mill;
  list.forEach(({
    c,
    w,
    main
  }) => {
    if (mainHabit && main && !onHabit) return;
    if (onHabit && cardTacticSameAsHabit(c, habitId)) return;
    const pre = cardTacticPresetOf(c);
    CARD_TACTIC_DIMS.forEach(d => {
      if (Number.isFinite(pre[d])) h[d] *= 1 + (pre[d] - 1) * w;
    });
  });
  const calm = list.filter(x => x.c.g === 'tCalm').reduce((a, x) => a * (1 - 0.5 * x.w), 1);
  CARD_TACTIC_DIMS.forEach(d => {
    h[d] = Math.min(2, Math.max(0.3, 1 + (h[d] - 1) * calm));
  });
  const turn = st ? cardTacticOwnTurn(st, p) : 0;
  const some = g => list.some(x => x.c.g === g && (x.w === 1 || turn % 3 === 0));
  if (some('tFlex')) h.flex = true;
  const mill = list.filter(x => x.c.g === 'tMill').reduce((a, x) => a + x.w, 0);
  if (mill) h.mill = Math.min(1, Math.max(h.mill || 0, mill));
  const back = list.find(x => x.c.g === 'tComeback');
  if (back && st) {
    const me = st.players[p],
      op = st.players[cardOther(p)];
    const life = me.mons.reduce((a, m) => a + Math.max(0, m.life), 0),
      max = me.mons.reduce((a, m) => a + m.max, 0);
    const losing = me.mons.filter(m => m.ko).length > op.mons.filter(m => m.ko).length || life * 2 <= max;
    const k = x => 1 + (x - 1) * back.w;
    if (losing) {
      h.keepGuard *= k(0.5);
      h.finish *= k(1.3);
      h.big *= k(1.3);
      h.area *= k(1.3);
    } else {
      h.keepGuard *= k(1.2);
      h.saveGuts *= k(1.2);
    }
  }
  return h;
};
const cardTacticKnobsOf = (base, st = null, p = 0, skipMain = false, habitId = null) => {
  const turn = st ? cardTacticOwnTurn(st, p) : 0;
  const out = {};
  (Array.isArray(base) ? base : []).forEach((id, i) => {
    const c = cardTacticOf(id);
    if (!c || c.cat !== 'base' || i > 0 && turn % 3 !== 0 || i === 0 && skipMain || cardTacticSameAsHabit(c, habitId)) return;
    const g = CARD_TACTIC_GROUPS.find(x => x.id === c.g) || {};
    Object.assign(out, g.knob || {});
  });
  return out;
};
const cardTacticOwnTurn = (st, p) => Math.max(0, Math.floor((st.turn + (p === st.first ? 1 : 0)) / 2));
const cardTacticAlive = pl => pl.mons.map((m, i) => m.ko ? -1 : i).filter(i => i >= 0);
const cardTacticMaxDamage = (db, mon) => {
  let best = 0;
  Object.values(db && db.cards || {}).forEach(c => {
    if (c && cardIsAttackKind(c.kind) && cardUsableBy(c, mon)) best = Math.max(best, c.damage || 0);
  });
  return best;
};
const cardTacticBigCost = 4;
const cardTacticIsBig = (st, c) => !!c && cardIsAttackKind(c.kind) && cardFieldCostOf(st, c.guts || 0) >= cardTacticBigCost;
const cardTacticCond = (db, st, p, card, row, fctx = {}) => {
  const me = st.players[p],
    opp = st.players[cardOther(p)];
  const foesAlive = cardTacticAlive(opp),
    mineAlive = cardTacticAlive(me);
  const hit = ok => ok ? {
    foes: null,
    mine: null
  } : null;
  const foes = list => list.length ? {
    foes: list,
    mine: null
  } : null;
  const mine = list => list.length ? {
    foes: null,
    mine: list
  } : null;
  const v = card.v;
  const hand = me.hand.map(n => cardOf(db, n)).filter(Boolean);
  const guts = me.guts.length;
  switch (card.g) {
    case 'any':
      return hit(true);
    case 'ko':
      {
        const ready = hand.filter(c => cardIsAttackKind(c.kind) && c.kind !== 'spe' && cardFieldCostOf(st, c.guts || 0) <= guts && me.mons.some(m => !m.ko && cardUsableBy(c, m)));
        return foes(foesAlive.filter(j => ready.some(c => (c.damage || 0) >= opp.mons[j].life)));
      }
    case 'lowest':
    case 'highest':
      {
        if (!foesAlive.length) return null;
        const pickV = card.g === 'lowest' ? Math.min(...foesAlive.map(j => opp.mons[j].life)) : Math.max(...foesAlive.map(j => opp.mons[j].life));
        return foes(foesAlive.filter(j => opp.mons[j].life === pickV));
      }
    case 'strongest':
      {
        if (!foesAlive.length) return null;
        const dm = foesAlive.map(j => ({
          j,
          d: cardTacticMaxDamage(db, opp.mons[j])
        }));
        const top = Math.max(...dm.map(x => x.d));
        return foes(dm.filter(x => x.d === top).map(x => x.j));
      }
    case 'attacker':
      return foes(foesAlive.filter(j => (opp.mons[j].attacks || 0) > 0));
    case 'leader':
      return foes(foesAlive.filter(j => j === 0));
    case 'type':
      {
        const t = {
          地上: 'ground',
          空中: 'air',
          水中: 'water'
        }[v];
        return foes(foesAlive.filter(j => cardMonType(opp.mons[j], st.turn) === t));
      }
    case 'blood':
      return foes(foesAlive.filter(j => v === '純血' ? cardIsPureMon(opp.mons[j]) : !cardIsPureMon(opp.mons[j])));
    case 'species':
      return foes(foesAlive.filter(j => row && row.sp && (opp.mons[j].species === row.sp || opp.mons[j].main === row.sp)));
    case 'foeLife':
      return foes(foesAlive.filter(j => opp.mons[j].life * 100 <= opp.mons[j].max * v));
    case 'myLife':
      return mine(mineAlive.filter(i => me.mons[i].life * 100 <= me.mons[i].max * v));
    case 'myGuts':
      return hit(guts >= v);
    case 'foeGutsLe':
      return hit(opp.guts.length <= v);
    case 'foeGutsGe':
      return hit(opp.guts.length >= v);
    case 'myHand':
      return hit(me.hand.length >= v);
    case 'foeHandGe':
      return hit(opp.hand.length >= v);
    case 'foeHandLe':
      return hit(opp.hand.length <= v);
    case 'myDeck':
      return hit(me.deck.length <= v);
    case 'foeDeck':
      return hit(opp.deck.length <= v);
    case 'guardN':
      return hit(hand.filter(c => cardIsGuardKind(c.kind)).length >= v);
    case 'guardKind':
      return hit(hand.some(c => c.kind === (v === '回避' ? 'dge' : 'blk')));
    case 'bigInHand':
      return hit(hand.some(c => cardTacticIsBig(st, c)));
    case 'areaInHand':
      return hit(hand.some(c => cardIsAttackKind(c.kind) && cardHasEff(c, 'area')));
    case 'breederInHand':
      return hit(hand.some(c => c.user === 'breeder'));
    case 'turnLe':
      return hit(cardTacticOwnTurn(st, p) <= v);
    case 'turnGe':
      return hit(cardTacticOwnTurn(st, p) >= v);
    case 'myAlive':
      return hit(mineAlive.length === v);
    case 'foeAlive':
      return hit(foesAlive.length === v);
    case 'koDiff':
      {
        const took = opp.mons.filter(m => m.ko).length,
          lost = me.mons.filter(m => m.ko).length;
        return hit(v === '勝っ' ? took > lost : lost > took);
      }
    case 'foeStun':
      return foes(foesAlive.filter(j => opp.mons[j].stunTurn > st.turn));
    case 'myStun':
      return mine(mineAlive.filter(i => me.mons[i].stunTurn >= st.turn));
    case 'foeCharge':
      return foes(foesAlive.filter(j => {
        const m = opp.mons[j];
        return !!m.charge || !!(m.mult && m.mult.turn > st.turn);
      }));
    case 'foeAir':
      return foes(foesAlive.filter(j => {
        const m = opp.mons[j];
        return m.type !== 'air' && cardMonType(m, st.turn) === 'air';
      }));
    case 'field':
      return hit(!!st.field && (v === '自分の' ? st.field.p === p : st.field.p !== p));
    case 'foeBig':
      {
        const g = opp.guts.length;
        if (g < cardTacticBigCost || !opp.hand.length) return null;
        return hit(Object.values(db.cards || {}).some(c => cardTacticIsBig(st, c) && cardFieldCostOf(st, c.guts || 0) <= g + 1 && foesAlive.some(j => cardUsableBy(c, opp.mons[j]))));
      }
    case 'myHandLe':
      return hit(me.hand.length <= v);
    case 'breederN':
      return hit(hand.filter(c => c.user === 'breeder').length >= 2);
    case 'breederUnused':
      return hit(!me.breederUsed);
    case 'myGutsLe':
      return hit(guts <= v);
    case 'myDiscard':
      return hit(me.discard.length >= v);
    case 'myKo':
      return hit(me.mons.some(m => m.ko));
    case 'noField':
      return hit(!st.field);
    case 'selfLife':
    case 'selfFresh':
    case 'selfType':
    case 'selfStun':
    case 'selfAdv':
      {
        const mi = fctx.mi;
        const m = Number.isInteger(mi) ? me.mons[mi] : null;
        if (!m || m.ko) return null;
        if (card.g === 'selfLife') return hit(m.life * 100 <= m.max * v);
        if (card.g === 'selfFresh') return hit(!(m.attacks > 0));
        if (card.g === 'selfType') return hit(cardMonType(m, st.turn) === {
          地上: 'ground',
          空中: 'air',
          水中: 'water'
        }[v]);
        if (card.g === 'selfStun') return hit(m.stunTurn >= st.turn);
        return foes(foesAlive.filter(j => hand.some(c => cardUsableBy(c, m) && (c.effects || []).some(e => e && e.t === 'multVs' && e.type === cardMonType(opp.mons[j], st.turn)))));
      }
    case 'incoming':
    case 'incomingKo':
    case 'incomingArea':
      {
        if (!st.pending || st.pending.defender !== p) return null;
        const dmg = cardAiIncomingDamage(db, st);
        const pd = st.pending,
          tgt = pd.targets[pd.ti];
        const target = tgt ? st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m] : null;
        if (card.g === 'incoming') return hit(dmg >= v);
        if (card.g === 'incomingKo') return hit(!!target && target.life <= dmg);
        return hit(cardHasEff(cardOf(db, pd.main), 'area'));
      }
    default:
      return null;
  }
};
const CARD_TACTIC_EFF = Object.freeze({
  回避されない: ['noEvade'],
  攻撃できなくする: ['stunOnHit', 'stunTarget', 'stunAllEnemies'],
  ガッツを減らす: ['gutsLossOnHit', 'oppGutsLoss'],
  吸い取る: ['drain'],
  '2回攻撃': ['extraAttack', 'extraAttackTarget', 'unlimitedAttacks'],
  防御で減らない: ['noBlockReduce'],
  回避されても半分: ['halfOnEvade'],
  種族に強い: ['multVs'],
  ダメージを割り振る: ['split'],
  '2枚同時': ['pair', 'combo', 'requires'],
  手札に戻る: ['returnOnHit'],
  カード投げ: ['tossBonus']
});
const CARD_TACTIC_BEFF = Object.freeze({
  回復する: ['heal'],
  倒れた子を戻す: ['revive'],
  攻撃できないを消す: ['unstunTarget'],
  相手を攻撃できなくする: ['stunTarget'],
  相手のガッツを減らす: ['oppGutsLoss'],
  両方のガッツを0にする: ['gutsZeroBoth'],
  山札からガッツへ: ['rush', 'deckToGuts'],
  カードを引く: ['draw'],
  捨て札から拾う: ['choose'],
  手札を引き直す: ['refresh'],
  もう1回攻撃させる: ['extraAttackTarget'],
  合体する: ['fuse'],
  付ける札をただにする: ['attachFree'],
  守りを名指しで封じる: ['attachBind'],
  捨て札を山札に戻す: ['gutsToDeckShuffle']
});
const CARD_TACTIC_FIELD = Object.freeze({
  ダメージを足す: 'fieldDmg',
  払うガッツを変える: 'fieldCost',
  大きいダメージを封じる: 'fieldBanDmg',
  山札を削る: 'fieldMill',
  純血のプライド: 'fieldPurePride',
  技の種類を封じる: 'fieldBanKind',
  持ちょうを変える: 'fieldType',
  じわじわ減らす: 'fieldBurn',
  ガッツの上限: 'fieldGutsMax',
  出すと引く: 'fieldDrawOnPlay'
});
const CARD_TACTIC_ATTACH = Object.freeze({
  ダメージを上げる: ['attachMult', 'attachAdd'],
  回避させない: ['attachNoEvade', 'attachNoGuard', 'attachNoBlockReduce'],
  ガッツを軽くする: ['attachCost', 'attachCostHalf', 'attachFree']
});
const CARD_TACTIC_SPE = Object.freeze({
  味方を回復: ['heal'],
  引く: ['draw'],
  空中になる: ['form', 'becomeAir'],
  安全になる: ['safe'],
  まゆと羽化: ['cocoon', 'emerge'],
  のりうつる: ['possess']
});
const CARD_TACTIC_CHARGE = Object.freeze({
  怒り: ['rage'],
  次の番の技を倍: ['nextTurnMult']
});
const CARD_TACTIC_GUARD_EFF = Object.freeze({
  はね返す守り: ['reflect'],
  半分にする守り: ['reduceHalf']
});
const CARD_TACTIC_DISRUPT = Object.freeze({
  手札を捨てさせる: ['discardOpp', 'peekPick', 'discardBothHands', 'oppHandToDeckBottom'],
  山札を削る: ['millOpp', 'fieldMill'],
  ガッツを減らす: ['oppGutsLoss', 'gutsLossOnHit', 'gutsZeroBoth'],
  番を飛ばす: ['skipTurn']
});
const cardTacticAttackFits = (db, st, act, o) => {
  const me = st.players[st.active];
  const main = cardOf(db, me.hand[o.hand[0]]);
  if (!main) return false;
  const cards = o.hand.map(i => cardOf(db, me.hand[i])).filter(Boolean);
  const v = act.v;
  switch (act.g) {
    case 'atk':
      return o.type === 'attack' || o.type === 'breeder' && (main.damage || 0) > 0;
    case 'kind':
      return o.type === 'attack' && main.kind === {
        ちから: 'pow',
        かしこさ: 'int',
        特殊: 'spe'
      }[v];
    case 'cost':
      {
        if (o.type !== 'attack') return false;
        const g = cardActionCost(db, st, st.active, me.hand, o.hand, o.mon);
        return v.startsWith('軽い') ? g <= 1 : v.startsWith('中') ? g >= 2 && g <= 3 : g >= cardTacticBigCost;
      }
    case 'reach':
      return o.type === 'attack' && (v === '全体攻撃' ? cardHasEff(main, 'area') : !cardHasEff(main, 'area'));
    case 'eff':
      return cards.some(c => (CARD_TACTIC_EFF[v] || []).some(t => cardHasEff(c, t)));
    case 'attach':
      return o.hand.length > 1 && cards.slice(1).some(c => cardHasEff(c, 'attach'));
    case 'bEff':
      {
        const br = cards.filter(c => c.user === 'breeder' && c.kind !== 'fld');
        if (v === '小さく攻撃する') return o.type === 'breeder' && (main.damage || 0) > 0;
        return br.some(c => (CARD_TACTIC_BEFF[v] || []).some(t => cardHasEff(c, t)));
      }
    case 'fieldCard':
      return main.kind === 'fld';
    case 'fieldKind':
      return main.kind === 'fld' && cardHasEff(main, CARD_TACTIC_FIELD[v]);
    case 'attachKind':
      return o.hand.length > 1 && cards.slice(1).some(c => (CARD_TACTIC_ATTACH[v] || []).some(t => cardHasEff(c, t)));
    case 'spe':
      return o.type === 'attack' && main.kind === 'spe' && (CARD_TACTIC_SPE[v] || []).some(t => cardHasEff(main, t));
    case 'chargeKind':
      return cards.some(c => (CARD_TACTIC_CHARGE[v] || []).some(t => cardHasEff(c, t)));
    case 'disrupt':
      return cards.some(c => (CARD_TACTIC_DISRUPT[v] || []).some(t => cardHasEff(c, t)));
    case 'charge':
      return cards.some(c => ['charge', 'rage', 'nextTurnMult'].some(t => cardHasEff(c, t)));
    default:
      return false;
  }
};
const cardTacticAimsAt = (st, o, foes) => {
  if (!foes) return true;
  const op = cardOther(st.active);
  if (o.target && o.target.p === op) return foes.includes(o.target.m);
  if (Array.isArray(o.split)) return foes.some(j => (o.split[j] || 0) > 0);
  return !o.target;
};
const cardTacticRowAct = (db, st, policy, phase, row, aim, ctx) => {
  const act = cardTacticOf(row.a);
  const p = phase === 'guard' ? st.pending.defender : st.active;
  if (act.phase !== 'all' && act.phase !== phase) return null;
  const me = st.players[p];
  const usable = o => !(o.type === 'attack' && ctx.skip.has(o.mon)) && !(ctx.noBreeder && (o.type === 'breeder' || o.hand.some(i => (cardOf(db, me.hand[i]) || {}).user === 'breeder')));
  const pickBest = (fits, floor = 0) => {
    const best = ctx.scored().find(x => x.s > floor && usable(x.o) && fits(x.o) && cardTacticAimsAt(st, x.o, aim.foes));
    if (!best) return null;
    const top = ctx.scored().find(x => usable(x.o));
    if (policy.gambitOnHabit && top && best.s < top.s - CARD_TACTIC_ROW_LOSS_MAX) return null;
    return {
      act: cardAiFillBind(db, st, best.o, policy)
    };
  };
  if (act.g === 'ace') {
    const aces = Array.isArray(policy.aces) ? policy.aces : [];
    if (!aces.length || phase !== 'attack') return null;
    return pickBest(o => o.hand.some(i => aces.includes(me.hand[i])));
  }
  if (phase === 'attack') {
    if (act.g === 'stop') return {
      act: {
        type: 'endAttacks'
      }
    };
    if (act.g === 'holdBreeder') {
      ctx.noBreeder = true;
      return null;
    }
    const mine = o => ctx.mi === null ? o.type === 'breeder' || (cardOf(db, me.hand[o.hand[0]]) || {}).kind === 'fld' || o.hand.some(i => (cardOf(db, me.hand[i]) || {}).user === 'breeder') : o.type === 'attack' && o.mon === ctx.mi;
    if (act.g === 'stance') {
      const mi = ctx.mi;
      const m = Number.isInteger(mi) ? me.mons[mi] : null;
      if (!m) return null;
      const alive = me.mons.filter(x => !x.ko);
      const v = act.v;
      if (v === 'この子は攻撃しない') {
        ctx.skip.add(mi);
        return null;
      }
      if (v === 'ライフの少ない子は温存') {
        if (alive.length > 1 && m.life === Math.min(...alive.map(x => x.life))) ctx.skip.add(mi);
        return null;
      }
      if (v === '攻撃は1回だけ') {
        if (m.attacks > 0) {
          ctx.skip.add(mi);
          return null;
        }
        return pickBest(mine);
      }
      if (v === 'ライフの多い子が先に') return m.life === Math.max(...alive.map(x => x.life)) ? pickBest(mine) : null;
      if (v === '何回でも攻める') return pickBest(mine, -1);
      return pickBest(mine);
    }
    return pickBest(o => mine(o) && cardTacticAttackFits(db, st, act, o));
  }
  if (phase === 'guard') {
    const pd = st.pending;
    const tgt = pd.targets[pd.ti];
    if (aim.mine && !(tgt && tgt.p === p && aim.mine.includes(tgt.m))) return null;
    const dmg = cardAiIncomingDamage(db, st);
    const target = tgt ? st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m] : null;
    const cardOfOpt = o => cardOf(db, me.hand[o.hand]) || {};
    if (act.g === 'noGuard') return {
      act: {
        type: 'pass'
      }
    };
    if (act.g === 'guardOver' && dmg < act.v) return {
      act: {
        type: 'pass'
      }
    };
    if (act.g === 'guardDie' && !(target && target.life <= dmg)) return {
      act: {
        type: 'pass'
      }
    };
    const only = act.g === 'guardFirst' ? o => act.v === '回避' ? cardOfOpt(o).kind === 'dge' : act.v === '防御' ? cardOfOpt(o).kind === 'blk' : (CARD_TACTIC_GUARD_EFF[act.v] || []).some(t => cardHasEff(cardOfOpt(o), t)) : act.g === 'cover' ? o => ['cover', 'shield', 'redirect'].some(t => cardHasEff(cardOfOpt(o), t)) : null;
    const g = cardAiChooseGuard(db, st, policy, () => 0, {
      force: true,
      only
    });
    return g.type !== 'pass' ? {
      act: g
    } : null;
  }
  if (phase === 'guts') {
    if (act.g === 'save') return {
      act: cardAiChooseGuts(db, st, {
        ...policy,
        habit: {
          ...(policy.habit || {}),
          saveGuts: Math.max(1.6, (policy.habit || {}).saveGuts || 1)
        }
      })
    };
    if (act.g === 'gutsN') return {
      act: cardAiChooseGuts(db, st, policy, {
        count: act.v
      })
    };
    if (act.g === 'keepGuard') return {
      act: cardAiChooseGuts(db, st, policy, {
        keepGuards: true
      })
    };
    if (act.g === 'gutsOrder') {
      const n = cardAiChooseGuts(db, st, policy).hand.length;
      const dead = c => !c || c.user !== 'breeder' && !me.mons.some(m => !m.ko && cardUsableBy(c, m));
      const order = me.hand.map((no, i) => ({
        i,
        c: cardOf(db, no)
      })).sort((x, y) => (act.v === '重い札' ? ((y.c || {}).guts || 0) - ((x.c || {}).guts || 0) : (dead(y.c) ? 1 : 0) - (dead(x.c) ? 1 : 0)) || x.i - y.i);
      return {
        act: {
          type: 'guts',
          hand: order.slice(0, n).map(x => x.i)
        }
      };
    }
  }
  return null;
};
const cardTacticBaseAttack = (db, st, policy, knobs, ctx) => {
  const p = st.active,
    me = st.players[p],
    opp = st.players[cardOther(p)];
  const effs = o => o.hand.flatMap(i => ((cardOf(db, me.hand[i]) || {}).effects || []).map(e => e && e.t));
  const foes = opp.mons.map((m, j) => ({
    m,
    j
  })).filter(x => !x.m.ko);
  const lowest = foes.length ? foes.slice().sort((a, b) => a.m.life / a.m.max - b.m.life / b.m.max)[0].j : -1;
  const highest = foes.length ? foes.slice().sort((a, b) => b.m.life - a.m.life)[0].j : -1;
  const list = ctx.scored().filter(x => {
    const o = x.o;
    if (o.type === 'attack' && ctx.skip.has(o.mon)) return false;
    if (ctx.noBreeder && (o.type === 'breeder' || o.hand.some(i => (cardOf(db, me.hand[i]) || {}).user === 'breeder'))) return false;
    const e = effs(o);
    if (knobs.light && o.type === 'attack' && cardActionCost(db, st, p, me.hand, o.hand, o.mon) > 1) return false;
    if (knobs.safe && e.some(t => /^selfDamage|^attachSelfIfHit$|^selfHurt$/.test(t)) && !cardAiWinsBy(db, st, o, p)) return false;
    if (knobs.noDraw && e.some(t => ['draw', 'rush', 'deckToGuts', 'refresh', 'oppDraw'].includes(t))) return false;
    if (knobs.keepHand && me.hand.length - o.hand.length < knobs.keepHand) return false;
    if (knobs.areaMin2 && foes.length < 2 && e.includes('area')) return false;
    return true;
  }).map(x => {
    const t = x.o.target && x.o.target.p !== p ? x.o.target.m : -1;
    return {
      ...x,
      s: x.s + (knobs.focus && t === lowest ? 1.5 : 0) + (knobs.spread && t === highest ? 1 : 0)
    };
  }).sort((a, b) => b.s - a.s);
  if (!list.length || list[0].s <= 0.3) return {
    act: {
      type: 'endAttacks'
    }
  };
  return {
    act: cardAiFillBind(db, st, list[0].o, policy)
  };
};
let cardTacticLastWhy = null;
const cardTacticTakeWhy = () => {
  const w = cardTacticLastWhy;
  cardTacticLastWhy = null;
  return w;
};
const cardTacticDecide = (db, st, policy) => {
  cardTacticLastWhy = null;
  const frames = cardTacticNormalizeFrames(policy && policy.gambit);
  if (st.winner !== null) return null;
  const phase = st.pending ? 'guard' : st.phase === 'guts' ? 'guts' : st.phase === 'main' ? 'attack' : null;
  if (!phase) return null;
  if (policy.gambitRandom && cardTacticSmartLevel(frames) === 'random') return {
    act: cardTacticRandomAct(db, st, policy)
  };
  const p = phase === 'guard' ? st.pending.defender : st.active;
  const sameId = policy.gambitOnHabit ? policy.gambitHabitId || null : null;
  const habit = cardTacticHabitOf(frames.base, st, p, policy.gambitKeepMain || policy.gambitOnHabit ? policy.habit : null, policy.gambitWhen || null, !!policy.gambitOnHabit, sameId);
  const knobs = cardTacticKnobsOf(frames.base, st, p, !!policy.gambitKeepMain, sameId);
  const pol = habit ? {
    ...policy,
    habit
  } : policy;
  let scored = null;
  const ctx = {
    mi: null,
    skip: new Set(),
    noBreeder: false,
    scored: () => {
      if (!scored) scored = cardAiAttackScored(db, st, cardAiAttackChoices(db, st, pol), pol);
      return scored;
    }
  };
  const order = [];
  if (phase === 'attack') {
    [0, 1, 2].forEach(mi => order.push({
      rows: frames.mons[mi],
      mi
    }));
    order.push({
      rows: frames.breeder,
      mi: null
    });
  }
  if (phase === 'guard') {
    const t = st.pending.targets[st.pending.ti];
    if (t && t.p === p) order.push({
      rows: frames.mons[t.m] || [],
      mi: t.m
    });
  }
  if (phase === 'guts') order.push({
    rows: frames.breeder,
    mi: null
  });
  const searchFirst = phase === 'attack' && !!policy.search;
  let hint = null,
    hintWhy = null;
  for (const fr of order) {
    if (hint) break;
    if (phase === 'attack' && fr.mi !== null && st.players[p].mons[fr.mi] && st.players[p].mons[fr.mi].ko) continue;
    for (const row of fr.rows) {
      if (!row.on) continue;
      const aim = cardTacticCond(db, st, p, cardTacticOf(row.c), row, {
        mi: fr.mi,
        phase
      });
      if (!aim) continue;
      ctx.mi = fr.mi;
      const got = cardTacticRowAct(db, st, pol, phase, row, aim, ctx);
      if (got && searchFirst) {
        hint = got.act;
        hintWhy = {
          c: row.c,
          a: row.a,
          mi: fr.mi,
          phase
        };
        break;
      }
      if (got) {
        cardTacticLastWhy = {
          c: row.c,
          a: row.a,
          mi: fr.mi,
          phase
        };
        return got;
      }
    }
  }
  if (searchFirst) {
    if (!hint && (ctx.skip.size || ctx.noBreeder || ['light', 'safe', 'noDraw', 'keepHand', 'focus', 'spread', 'areaMin2'].some(k => knobs[k]))) {
      const b = cardTacticBaseAttack(db, st, pol, knobs, ctx);
      hint = b && b.act;
    }
    return {
      policy: {
        ...pol,
        searchHint: hint || null,
        searchHintWhy: hintWhy,
        searchSkip: [...ctx.skip],
        searchNoBreeder: ctx.noBreeder
      }
    };
  }
  if (phase === 'attack' && (ctx.skip.size || ctx.noBreeder || ['light', 'safe', 'noDraw', 'keepHand', 'focus', 'spread', 'areaMin2'].some(k => knobs[k]))) return cardTacticBaseAttack(db, st, pol, knobs, ctx);
  if (phase === 'guard') {
    const pd = st.pending,
      tgt = pd.targets[pd.ti];
    const target = tgt ? st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m] : null;
    const dies = !!target && target.life <= cardAiIncomingDamage(db, st);
    if (knobs.noGuardUnlessFinish && !dies) return {
      act: {
        type: 'pass'
      }
    };
    if (knobs.guardDieOnly) {
      if (!dies) return {
        act: {
          type: 'pass'
        }
      };
      const g = cardAiChooseGuard(db, st, pol, () => 0, {
        force: true
      });
      return {
        act: g
      };
    }
    if (knobs.guardAll) {
      const g = cardAiChooseGuard(db, st, pol, () => 0, {
        force: true,
        only: knobs.light ? o => ((cardOf(db, st.players[p].hand[o.hand]) || {}).guts || 0) <= 1 : null
      });
      if (g.type !== 'pass') return {
        act: g
      };
    }
    if (knobs.light) {
      const g = cardAiChooseGuard(db, st, pol, () => 0.5, {
        only: o => ((cardOf(db, st.players[p].hand[o.hand]) || {}).guts || 0) <= 1
      });
      return {
        act: g
      };
    }
  }
  if (phase === 'guts' && knobs.keepHand) {
    const g = cardAiChooseGuts(db, st, pol);
    const room = Math.max(0, st.players[p].hand.length - knobs.keepHand);
    return {
      act: {
        ...g,
        hand: g.hand.slice(0, room)
      }
    };
  }
  return habit ? {
    policy: pol
  } : null;
};
const CARD_AI_TACTIC_BASE = Object.freeze({
  mua: ['tAttack', 'tFinish', 'tBig'],
  momosuke: ['tDisrupt', 'tJam', 'tCalm'],
  kiki: ['tSave', 'tBig', 'tSteady'],
  kyuko: ['tBalance', 'tCalm', 'tFinish'],
  dra: ['tGuard', 'tSteady', 'tMill'],
  atsu: ['tFlex', 'tArea', 'tSteady'],
  sorashido: ['tMill', 'tDisrupt', 'tGuard'],
  erubin: ['tBalance', 'tSteady', 'tFinish']
});
const CARD_AI_TACTIC_COUNT = Object.freeze({
  expert: 2,
  master: 3
});
const CARD_AI_TACTIC_WHEN = Object.freeze({
  mua: [null, 'foeLow', 'gutsFull'],
  momosuke: [null, 'lowLife', 'ahead'],
  kiki: [null, 'gutsFull', null],
  kyuko: [null, 'behind', 'foeLow'],
  dra: [null, 'lowLife', 'foeDeckLow'],
  atsu: [null, 'foeFull', 'lowLife'],
  sorashido: [null, 'foeHandFull', 'lowLife'],
  erubin: [null, 'lowLife', 'foeLow']
});
const cardAiTacticWhenHit = (name, st, p) => {
  const me = st.players[p],
    op = st.players[cardOther(p)];
  const alive = pl => pl.mons.filter(m => !m.ko);
  const life = pl => alive(pl).reduce((a, m) => a + Math.max(0, m.life), 0),
    max = pl => pl.mons.reduce((a, m) => a + m.max, 0);
  const kos = pl => pl.mons.filter(m => m.ko).length;
  if (name === 'foeLow') return alive(op).some(m => m.life * 10 <= m.max * 3);
  if (name === 'gutsFull') return me.guts.length >= 5;
  if (name === 'lowLife') return life(me) * 2 <= max(me);
  if (name === 'ahead') return kos(op) > kos(me);
  if (name === 'behind') return kos(me) > kos(op);
  if (name === 'foeDeckLow') return op.deck.length <= 15;
  if (name === 'foeFull') return alive(op).length >= 3;
  if (name === 'foeHandFull') return op.hand.length >= 4;
  return false;
};
const CARD_AI_TACTIC_ROWS = Object.freeze({
  mua: [[{
    c: 'myGuts.5',
    a: 'cost.大技(4以上)'
  }], [{
    c: 'foeAlive.1',
    a: 'cost.大技(4以上)'
  }]],
  momosuke: [[{
    c: 'foeHandGe.4',
    a: 'disrupt.手札を捨てさせる'
  }], [{
    c: 'incomingKo',
    a: 'guard'
  }]],
  kiki: [[{
    c: 'myGuts.7',
    a: 'cost.大技(4以上)'
  }], [{
    c: 'incomingKo',
    a: 'guard'
  }]],
  kyuko: [[{
    c: 'koDiff.負け',
    a: 'guard'
  }], [{
    c: 'ko',
    a: 'atk'
  }]],
  dra: [[{
    c: 'incoming.3',
    a: 'guard'
  }], [{
    c: 'foeDeck.5',
    a: 'disrupt.山札を削る'
  }]],
  atsu: [[{
    c: 'foeAlive.3',
    a: 'reach.全体攻撃'
  }], [{
    c: 'myLife.50',
    a: 'guard'
  }]],
  sorashido: [[{
    c: 'foeDeck.20',
    a: 'disrupt.山札を削る'
  }], [{
    c: 'incoming.5',
    a: 'guard'
  }]],
  erubin: [[{
    c: 'incomingKo',
    a: 'guard'
  }], [{
    c: 'ko',
    a: 'atk'
  }]]
});
const cardAiTacticGambit = (who, levelId) => {
  const n = CARD_AI_TACTIC_COUNT[levelId];
  const list = CARD_AI_TACTIC_BASE[who];
  if (!n || !list) return null;
  const rows = (CARD_AI_TACTIC_ROWS[who] || []).slice(0, n - 1).flat().map(r => ({
    ...r,
    on: true
  }));
  return {
    base: [0, 1, 2].map(i => i < n ? list[i] || null : null),
    breeder: [],
    mons: [rows, rows, rows]
  };
};
const CARD_SHARE_TILTS = Object.freeze([{
  id: 'attack',
  label: '攻める'
}, {
  id: 'keepGuard',
  label: '守りを残す'
}, {
  id: 'saveGuts',
  label: 'ガッツをためる'
}, {
  id: 'big',
  label: '大技'
}, {
  id: 'disrupt',
  label: '相手を崩す'
}, {
  id: 'area',
  label: '全体技'
}, {
  id: 'finish',
  label: 'とどめ'
}]);
const CARD_SHARE_TILT_MUL = Object.freeze({
  '-1': 0.6,
  0: 1,
  1: 1.6
});
const CARD_SHARE_ACES_MAX = 3;
const cardShareNormalizeTactics = (v, deck = null) => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const habit = typeof r.habit === 'string' && Object.prototype.hasOwnProperty.call(CARD_AI_HABITS, r.habit) ? r.habit : 'kyuko';
  const tilt = {};
  CARD_SHARE_TILTS.forEach(t => {
    const n = r.tilt && r.tilt[t.id];
    tilt[t.id] = n === -1 || n === 1 ? n : 0;
  });
  const inDeck = deck && Array.isArray(deck.cards) ? new Set(deck.cards) : null;
  const aces = [...new Set((Array.isArray(r.aces) ? r.aces : []).filter(x => typeof x === 'string' && /^[A-Z]?[0-9]{3}$/.test(x) && (!inDeck || inDeck.has(x))))].slice(0, CARD_SHARE_ACES_MAX);
  const name = typeof r.name === 'string' ? r.name.slice(0, 20) : '';
  const f = r.f && typeof r.f === 'object' && !Array.isArray(r.f) && typeof cardTacticPackFrames === 'function' ? cardTacticPackFrames(cardTacticUnpackFrames(r.f)) : null;
  return {
    habit,
    tilt,
    aces,
    name,
    ...(f ? {
      f
    } : {})
  };
};
const cardShareSmartLevel = tactics => {
  const t = cardShareNormalizeTactics(tactics);
  return t.f && typeof cardTacticSmartLevel === 'function' ? cardTacticSmartLevel(cardTacticUnpackFrames(t.f)) : 'expert';
};
const CARD_SHARE_SMART_LABEL = Object.freeze({
  expert: 'EXPERT',
  master: 'MASTER',
  grandmaster: 'GRAND MASTER',
  hell: 'HELL',
  legend: 'LEGEND'
});
const CARD_SHARE_SEARCH = Object.freeze({
  grandmaster: Object.freeze({
    k: 3,
    r: 1,
    h: 1,
    eval: 'ko'
  }),
  hell: Object.freeze({
    k: 3,
    r: 1,
    h: 2,
    eval: 'ko'
  }),
  legend: Object.freeze({
    k: 4,
    r: 2,
    h: 4,
    eval: 'alive'
  })
});
const cardShareMainHabit = (frames, fallback = 'kyuko') => {
  const c = frames && typeof cardTacticOf === 'function' ? cardTacticOf(frames.base[0]) : null;
  const g = c && typeof CARD_TACTIC_GROUPS !== 'undefined' ? CARD_TACTIC_GROUPS.find(x => x.id === c.g) : null;
  return g && g.habit || fallback || 'kyuko';
};
const cardShareFightLevel = tactics => cardShareSmartLevel(tactics) === 'expert' ? 'expert' : 'master';
const cardSharePolicy = (tactics, levelId, opts = {}) => {
  const t = cardShareNormalizeTactics(tactics);
  const search = CARD_SHARE_SEARCH[cardShareSmartLevel(t)] || null;
  if (t.f) {
    const frames = cardTacticUnpackFrames(t.f);
    const base = cardAiPolicy(t.habit, cardShareFightLevel(t), {
      ...opts,
      noTactics: true
    });
    return {
      ...base,
      gambit: frames,
      gambitOnHabit: true,
      gambitHabitId: t.habit,
      aces: t.aces.slice(),
      ...(search ? {
        search
      } : {})
    };
  }
  const base = cardAiPolicy(t.habit, cardShareFightLevel(t), {
    ...opts,
    noTactics: true
  });
  const habit = {
    ...base.habit
  };
  CARD_SHARE_TILTS.forEach(x => {
    if (Number.isFinite(habit[x.id])) habit[x.id] = habit[x.id] * CARD_SHARE_TILT_MUL[t.tilt[x.id]];
  });
  return {
    ...base,
    habit,
    aces: t.aces.slice()
  };
};
const CARD_EVENT_BONUS = Object.freeze({
  id: 'xmas_2026',
  name: 'クリスマスイベント',
  startAt: '2026-11-28T10:00:00+09:00',
  endAt: '2026-12-31T04:00:00+09:00',
  mult: 1.5,
  label: '1.5倍'
});
let cardEventBonusForce = false;
const cardEventBonusOn = (nowMs = Date.now()) => {
  if (cardEventBonusForce === true) return true;
  const t = Number(nowMs);
  if (!Number.isFinite(t)) return false;
  return t >= Date.parse(CARD_EVENT_BONUS.startAt) && t < Date.parse(CARD_EVENT_BONUS.endAt);
};
const cardEventBonusMult = (nowMs = Date.now()) => cardEventBonusOn(nowMs) ? CARD_EVENT_BONUS.mult : 1;
const cardEventBonusApply = (n, ev = 1) => {
  const v = Number.isFinite(n) ? n : 0;
  return Number.isFinite(ev) && ev > 1 && v > 0 ? Math.round(v * ev) : v;
};
const EVENT_BONUS_WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const eventBonusTimeLabel = (iso, minusMin = 0) => {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms - minusMin * 60000 + 9 * 3600000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${EVENT_BONUS_WEEK[d.getUTCDay()]}) ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
const eventBonusPeriodLabel = (startAt, endAt) => `${eventBonusTimeLabel(startAt)} 〜 ${eventBonusTimeLabel(endAt, 1)}`;
const xmasEventBonusHelpRows = () => {
  const ev = typeof RAID_XMAS_EVENT !== 'undefined' ? RAID_XMAS_EVENT : null;
  if (!ev) return [];
  const rows = [['期間', `${new Date(Date.parse(ev.startAt) + 9 * 3600000).getUTCFullYear()}/${eventBonusPeriodLabel(ev.startAt, ev.endAt)}`]];
  const camps = typeof RHYTHM_EVENT_POINT_CAMPAIGNS !== 'undefined' && Array.isArray(RHYTHM_EVENT_POINT_CAMPAIGNS) ? RHYTHM_EVENT_POINT_CAMPAIGNS : [];
  const beat = camps.find(c => c && c.id === 'xmas_2026');
  if (beat && Number(beat.boost) > 0) {
    const loop = Number(beat.loopBoost) > 0 ? Number(beat.loopBoost) : null;
    rows.push(['モンヒロビート', `ビートP${loop === Number(beat.boost) ? 'とクイック周回の周回数' : ''}が${beat.boost}倍(${eventBonusPeriodLabel(beat.startAt, beat.endAt)})`]);
  }
  if (typeof CARD_EVENT_BONUS !== 'undefined' && CARD_EVENT_BONUS && Number(CARD_EVENT_BONUS.mult) > 1) {
    rows.push(['MFバトルカード', `対戦のビートP・カードランクの経験値・クイック周回が${CARD_EVENT_BONUS.mult}倍(期間中)`]);
  }
  if (typeof XMAS_BATTLE_BONUS_RATE !== 'undefined' && Number(XMAS_BATTLE_BONUS_RATE) > 1) {
    rows.push(['モンヒロバトル', `経験値とダイヤが${XMAS_BATTLE_BONUS_RATE}倍(期間中)`]);
  }
  rows.push(['見られる場所', 'HOMEの「聖夜の名探偵」の「ボーナス」タブと、ヘルプのクリスマスイベントの頁']);
  return rows;
};
const CARD_TOUR_SINGLE_MAX = 9;
const CARD_TOUR_GROUP_SIZE = 5;
const CARD_TOUR_MIN_SEATS = 4;
const CARD_TOUR_FINAL_TOP = 2;
const CARD_TOUR_ASSIST_LEVEL = 'expert';
const CARD_TOUR_MAX_STEPS = 4000;
const cardTourHash = text => {
  let h = 0x811c9dc5;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
};
const cardTourRand = key => {
  let s = cardTourHash(key) || 1;
  return () => {
    const n = cardRngNext(s);
    s = n.s;
    return n.v;
  };
};
const cardTourMatchSeed = (tourId, stage, group, day, a, b) => cardTourHash(`${tourId}|${stage}|${group}|${day}|${a}|${b}`) % 2147483646 + 1;
const cardTourGroups = (ids, key) => {
  const list = Array.isArray(ids) ? ids.slice() : [];
  const fill = g => {
    const out = g.slice();
    let k = 0;
    while (out.length < CARD_TOUR_MIN_SEATS) out.push({
      assist: k++
    });
    return out;
  };
  if (list.length <= CARD_TOUR_SINGLE_MAX) return [fill(list)];
  const rand = cardTourRand(`groups|${key}`);
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const n = Math.ceil(list.length / CARD_TOUR_GROUP_SIZE);
  const groups = Array.from({
    length: n
  }, () => []);
  list.forEach((id, i) => groups[i % n].push(id));
  return groups.map(fill);
};
const cardTourRoundRobin = size => {
  const n = Math.max(0, Math.floor(size));
  if (n < 2) return [];
  const seats = Array.from({
    length: n % 2 ? n + 1 : n
  }, (_, i) => i);
  const m = seats.length;
  const days = [];
  for (let d = 0; d < m - 1; d++) {
    const day = [];
    for (let i = 0; i < m / 2; i++) {
      const a = seats[i],
        b = seats[m - 1 - i];
      if (a < n && b < n) day.push(d % 2 ? [b, a] : [a, b]);
    }
    days.push(day);
    seats.splice(1, 0, seats.pop());
  }
  return days;
};
const cardTourSchedule = (tourId, groups, stage = 'group', dayFrom = 0) => {
  const out = [];
  (groups || []).forEach((g, gi) => {
    cardTourRoundRobin(g.length).forEach((pairs, d) => pairs.forEach(([a, b]) => {
      const day = dayFrom + d;
      const seed = cardTourMatchSeed(tourId, stage, gi, day, a, b);
      out.push({
        stage,
        group: gi,
        day,
        a,
        b,
        seed,
        first: seed % 2
      });
    }));
  });
  return out;
};
const cardTourStageDays = groups => Math.max(0, ...(groups || []).map(g => cardTourRoundRobin(g.length).length));
const cardTourStandings = (seats, matches, order = null) => {
  const rec = Array.from({
    length: seats
  }, (_, i) => ({
    seat: i,
    wins: 0,
    losses: 0,
    kos: 0
  }));
  const beat = new Set();
  (matches || []).forEach(m => {
    if (m.winner !== 0 && m.winner !== 1) return;
    const w = m.winner === 0 ? m.a : m.b,
      l = m.winner === 0 ? m.b : m.a;
    if (!rec[w] || !rec[l]) return;
    rec[w].wins += 1;
    rec[l].losses += 1;
    const k = Array.isArray(m.kos) ? m.kos : [0, 0];
    if (rec[m.a]) rec[m.a].kos += Number(k[0]) || 0;
    if (rec[m.b]) rec[m.b].kos += Number(k[1]) || 0;
    beat.add(`${w}>${l}`);
  });
  const early = i => Array.isArray(order) && Number.isFinite(order[i]) ? order[i] : i;
  const tie = r => `${r.wins}|${r.kos}`;
  const tied = {};
  rec.forEach(r => {
    tied[tie(r)] = (tied[tie(r)] || 0) + 1;
  });
  const rank = rec.slice().sort((x, y) => y.wins - x.wins || y.kos - x.kos || (tied[tie(x)] === 2 ? beat.has(`${x.seat}>${y.seat}`) ? -1 : beat.has(`${y.seat}>${x.seat}`) ? 1 : 0 : 0) || early(x.seat) - early(y.seat)).map(r => r.seat);
  return {
    rank,
    rec
  };
};
const cardTourFinalists = groupRanks => Array.isArray(groupRanks) && groupRanks.length > 1 ? groupRanks.flatMap((rank, gi) => rank.slice(0, CARD_TOUR_FINAL_TOP).map(seat => ({
  group: gi,
  seat
}))) : null;
const CARD_TOUR_KO_MAX = 16;
const cardTourKoSize = n => {
  let s = 2;
  while (s < n) s *= 2;
  return s;
};
const cardTourKoOrder = size => {
  let o = [0];
  while (o.length < size) {
    const m = o.length * 2;
    o = o.flatMap(x => [x, m - 1 - x]);
  }
  return o;
};
const cardTourKoFirst = (n, key) => {
  const size = cardTourKoSize(n);
  const r = cardTourRand(`${key}|ko`);
  const seeds = Array.from({
    length: n
  }, (_, i) => ({
    i,
    w: r()
  })).sort((x, y) => x.w - y.w).map(x => x.i);
  const slot = cardTourKoOrder(size).map(rank => rank < n ? seeds[rank] : null);
  return Array.from({
    length: size / 2
  }, (_, k) => slot[2 * k] === null ? [slot[2 * k + 1], null] : [slot[2 * k], slot[2 * k + 1]]);
};
const cardTourKoWinners = (pairs, results) => {
  const out = [];
  for (let k = 0; k < pairs.length; k++) {
    const [a, b] = pairs[k];
    if (b === null) {
      out.push(a);
      continue;
    }
    const w = results[k];
    if (w !== 0 && w !== 1) return null;
    out.push(w === 0 ? a : b);
  }
  return out;
};
const cardTourKoNextPairs = winners => winners.length < 2 ? [] : Array.from({
  length: winners.length / 2
}, (_, k) => [winners[2 * k], winners[2 * k + 1]]);
const cardTourKoMatches = (tourId, pairs, round, stage = 'ko', dayFrom = 0) => pairs.flatMap(([a, b], slot) => {
  if (b === null) return [];
  const seed = cardTourMatchSeed(tourId, stage, round, slot, a, b);
  return [{
    stage,
    group: 0,
    day: dayFrom + round,
    round,
    slot,
    a,
    b,
    seed,
    first: seed % 2
  }];
});
const cardTourKoPlaces = rounds => {
  const out = {};
  const total = rounds.length ? Math.log2(rounds[0].pairs.length * 2) : 0;
  rounds.forEach(({
    pairs,
    results
  }, r) => {
    const left = total - r;
    pairs.forEach(([a, b], k) => {
      if (b === null) return;
      const w = results[k];
      if (w !== 0 && w !== 1) return;
      out[w === 0 ? b : a] = 2 ** (left - 1) + 1;
      if (left === 1) out[w === 0 ? a : b] = 1;
    });
  });
  return out;
};
const cardTourSidePolicy = (db, side, key) => {
  if (side && side.assist) {
    const deck = cardAiBuildDeck(db, side.assist, CARD_TOUR_ASSIST_LEVEL, cardAiSeededRand(`tour|${key}|${side.assist}`));
    return {
      deck,
      policy: cardAiPolicy(side.assist, CARD_TOUR_ASSIST_LEVEL, {
        sameBlood: !!deck.sameBlood
      })
    };
  }
  return {
    deck: side.deck,
    policy: cardSharePolicy(side.tactics, 'normal')
  };
};
const cardTourPlay = (db, sideA, sideB, {
  seed,
  first = 0,
  key = ''
}) => {
  const A = cardTourSidePolicy(db, sideA, `${key}|a`),
    B = cardTourSidePolicy(db, sideB, `${key}|b`);
  let st = cardCreateGame(db, {
    decks: [A.deck, B.deck],
    names: ['A', 'B'],
    seed,
    first
  });
  let r = seed * 7919 >>> 0 || 1;
  const rand = () => {
    const n = cardRngNext(r);
    r = n.s;
    return n.v;
  };
  const pol = [A.policy, B.policy];
  const acts = [];
  let steps = 0;
  for (; steps < CARD_TOUR_MAX_STEPS && st.winner === null; steps++) {
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    let act = cardAiChooseAction(db, st, pol[who], rand);
    let next = act && cardApplyAction(db, st, act);
    if (!next) {
      act = st.pending ? {
        type: 'pass'
      } : st.phase === 'main' ? {
        type: 'endAttacks'
      } : st.phase === 'guts' ? {
        type: 'guts',
        hand: []
      } : null;
      next = act && cardApplyAction(db, st, act);
      if (!next) break;
    }
    acts.push([who, act]);
    st = next;
  }
  const kos = [cardKoCount(st, 0), cardKoCount(st, 1)];
  const decks = [A.deck, B.deck];
  if (st.winner === 0 || st.winner === 1) return {
    winner: st.winner,
    kos,
    acts,
    steps,
    decided: /山札/.test(String(st.reason || '')) ? 'deck' : 'ko',
    rules: typeof CARD_REPLAY_RULES !== 'undefined' ? CARD_REPLAY_RULES : null,
    decks
  };
  const life = p => st.players[p].mons.reduce((a, m) => a + Math.max(0, m.ko ? 0 : m.life), 0);
  const winner = kos[0] !== kos[1] ? kos[0] > kos[1] ? 0 : 1 : life(0) !== life(1) ? life(0) > life(1) ? 0 : 1 : cardOther(first);
  return {
    winner,
    kos,
    acts,
    steps,
    decided: 'limit',
    rules: typeof CARD_REPLAY_RULES !== 'undefined' ? CARD_REPLAY_RULES : null,
    decks
  };
};
const cardTourNormalizeRewards = raw => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const num = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(100000, Math.floor(Number(v)))) : 0;
  const ranks = (Array.isArray(r.ranks) ? r.ranks : []).slice(0, 16).map(x => ({
    point: num(x && x.point)
  }));
  return {
    ranks,
    participation: {
      point: num(r.participation && r.participation.point)
    },
    perWin: num(r.perWin)
  };
};
const cardTourRewardOf = (rewards, place, wins) => {
  const t = cardTourNormalizeRewards(rewards);
  const r = Number.isInteger(place) && place >= 1 ? t.ranks[place - 1] : null;
  const base = r ? r.point : t.participation.point;
  return {
    point: base + t.perWin * Math.max(0, Math.floor(Number(wins) || 0))
  };
};
const CARD_RAID_BOSS = Object.freeze({
  id: 'raid_xmas_2026',
  name: '黒いサンタ',
  deckName: '奪われた贈り物',
  monsters: Object.freeze(['C-008', 'C-055', 'C-003']),
  hare: Object.freeze(['C-008', 'C-055', 'C-010']),
  others: Object.freeze(['C-047', 'C-024', 'C-003']),
  favor: 'hare',
  favorBonus: 0.6,
  cardNoise: 0.45,
  habit: Object.freeze({
    attack: 1.2,
    keepGuard: 0.8,
    saveGuts: 0.8,
    big: 1.0,
    disrupt: 1.7,
    area: 1.3,
    finish: 1.3
  }),
  prefer: Object.freeze(['大声'])
});
const CARD_RAID_TIERS = Object.freeze([Object.freeze({
  level: 'hard',
  life: 1,
  rate: 1.0,
  ai: Object.freeze({
    whim: 0.04,
    sloppy: 0.08,
    readHand: true
  })
}), Object.freeze({
  level: 'expert',
  life: 1,
  rate: 1.25,
  ai: Object.freeze({
    whim: 0.02,
    sloppy: 0.03,
    readHand: true
  })
}), Object.freeze({
  level: 'master',
  life: 1,
  rate: 1.5,
  ai: Object.freeze({
    whim: 0.01,
    sloppy: 0,
    readHand: true
  })
}), Object.freeze({
  level: 'master',
  life: 1,
  rate: 1.75,
  ai: Object.freeze({
    whim: 0,
    sloppy: 0,
    readHand: true
  })
}), Object.freeze({
  level: 'master',
  life: 1,
  rate: 2.0,
  ai: Object.freeze({
    whim: 0,
    sloppy: 0,
    readHand: true
  })
})]);
const cardRaidTierOf = tierIndex => CARD_RAID_TIERS[Math.min(CARD_RAID_TIERS.length - 1, Math.max(0, Math.floor(Number(tierIndex) || 0)))];
const CARD_RAID_DAMAGE = Object.freeze({
  perPoint: 8000,
  perKo: 40000,
  win: 150000,
  cap: null
});
const cardRaidBossMonsters = (db, rnd = null) => {
  const ok = list => list.filter(no => cardMonsterOf(db, no));
  if (!rnd) return ok(CARD_RAID_BOSS.monsters);
  const pick = (list, n) => {
    const a = ok(list).slice();
    const out = [];
    while (a.length && out.length < n) out.push(a.splice(Math.floor(rnd() * a.length), 1)[0]);
    return out;
  };
  const out = [...pick(CARD_RAID_BOSS.hare, 2), ...pick(CARD_RAID_BOSS.others, 1)];
  const sp = out.map(no => cardMonsterOf(db, no).species);
  return out.length === 3 && new Set(sp).size === 3 ? out : ok(CARD_RAID_BOSS.monsters);
};
const cardRaidBossDeck = (db, tierIndex = 0, seed = null) => {
  const tier = cardRaidTierOf(tierIndex);
  const cfg = CARD_AI_BUILD[tier.level] || CARD_AI_BUILD.normal;
  const habit = CARD_RAID_BOSS.habit;
  const roll = seed !== null && seed !== undefined && Number.isFinite(Number(seed));
  const rnd = cardAiSeededRand(`${CARD_RAID_BOSS.id}:${tier.level}${roll ? `:${Math.floor(Number(seed))}` : ''}`);
  const monsters = cardRaidBossMonsters(db, roll ? rnd : null);
  const mons = monsters.map(no => cardMonsterOf(db, no));
  const noise = cfg.noise + (roll ? CARD_RAID_BOSS.cardNoise : 0);
  const favor = c => c.user === CARD_RAID_BOSS.favor ? CARD_RAID_BOSS.favorBonus : 0;
  const pool = Object.values(db.cards).filter(c => c.ready && (c.user === 'any' || c.user === 'breeder' || mons.some(m => cardUsableBy(c, {
    ...m,
    ko: false
  }))));
  const byName = {};
  pool.forEach(c => {
    const v = cardAiCardValue(c, habit) + favor(c) + noise * (rnd() * 2 - 1);
    if (!byName[c.name] || byName[c.name].v < v) byName[c.name] = {
      c,
      v
    };
  });
  const ranked = Object.values(byName).sort((a, b) => b.v - a.v || (a.c.no < b.c.no ? -1 : 1));
  const cards = [];
  const count = no => cards.filter(n => n === no).length;
  const add = (c, n) => {
    for (let i = 0; i < n && cards.length < CARD_BATTLE_DECK_SIZE && count(c.no) < CARD_DECK_COPY_MAX; i++) cards.push(c.no);
  };
  const used = new Set();
  CARD_RAID_BOSS.prefer.forEach(name => {
    const x = byName[name];
    if (x) {
      used.add(name);
      add(x.c, CARD_DECK_COPY_MAX);
    }
  });
  const guards = ranked.filter(x => cardIsGuardKind(x.c.kind));
  const guardLanes = mons.map(m => guards.filter(x => x.c.user === 'any' || cardUsableBy(x.c, {
    ...m,
    ko: false
  })));
  for (let gi = 0, miss = 0, g = 0; g < 14 && miss < guardLanes.length; gi = (gi + 1) % guardLanes.length) {
    const x = guardLanes[gi].find(y => !used.has(y.c.name));
    if (!x) {
      miss += 1;
      continue;
    }
    miss = 0;
    used.add(x.c.name);
    const before = cards.length;
    add(x.c, Math.min(CARD_DECK_COPY_MAX, 14 - g));
    g += cards.length - before;
  }
  const attacks = ranked.filter(x => !cardIsGuardKind(x.c.kind));
  const lanes = [...mons.map(m => attacks.filter(x => x.c.user !== 'any' && x.c.user !== 'breeder' && cardUsableBy(x.c, {
    ...m,
    ko: false
  }))), attacks.filter(x => x.c.user === 'any' || x.c.user === 'breeder')];
  let heavy = cards.filter(no => {
    const c = cardOf(db, no);
    return c && !cardIsGuardKind(c.kind) && c.guts >= 5;
  }).length;
  for (let li = 0, loop = 0; cards.length < CARD_BATTLE_DECK_SIZE && loop < 400; li = (li + 1) % lanes.length, loop++) {
    const x = lanes[li].find(y => !used.has(y.c.name) && !(y.c.guts >= 5 && heavy >= 8) && !cardHasEff(y.c, 'attach'));
    if (!x) continue;
    used.add(x.c.name);
    const before = cards.length;
    add(x.c, CARD_DECK_COPY_MAX);
    if (x.c.guts >= 5) heavy += cards.length - before;
  }
  for (const x of ranked) {
    if (cards.length >= CARD_BATTLE_DECK_SIZE) break;
    add(x.c, CARD_DECK_COPY_MAX);
  }
  const deck = {
    monsters: monsters.slice(),
    cards
  };
  if (cardDeckProblems(db, deck).length) return cardAiBuildDeck(db, 'kyuko', tier.level, rnd);
  return deck;
};
const cardRaidBossPolicy = (tierIndex = 0) => {
  const tier = cardRaidTierOf(tierIndex);
  const base = cardAiPolicy('kyuko', tier.level, {
    noTactics: true
  });
  return {
    ...base,
    level: {
      ...base.level,
      ...(tier.ai || {})
    },
    habit: {
      ...CARD_RAID_BOSS.habit
    }
  };
};
const cardRaidPrepareGame = (st, tierIndex = 0, p = 1) => {
  const tier = cardRaidTierOf(tierIndex);
  const pl = st && st.players && st.players[p];
  if (!pl) return st;
  pl.mons.forEach(m => {
    const life = Math.max(1, Math.round(m.max * tier.life));
    m.life = life;
    m.max = life;
  });
  st.raid = {
    boss: CARD_RAID_BOSS.id,
    tier: Math.max(0, Math.floor(Number(tierIndex) || 0)),
    side: p
  };
  return st;
};
const cardRaidDealt = (st, p = 1) => {
  const pl = st && st.players && st.players[p];
  if (!pl) return {
    dealt: 0,
    kos: 0,
    lifeMax: 0
  };
  let dealt = 0,
    kos = 0,
    lifeMax = 0;
  pl.mons.forEach(m => {
    const max = Math.max(0, Number(m.max) || 0);
    const life = Math.max(0, Math.min(max, Number(m.life) || 0));
    lifeMax += max;
    dealt += max - life;
    if (m.ko) kos += 1;
  });
  return {
    dealt,
    kos,
    lifeMax
  };
};
const cardRaidDamage = ({
  dealt = 0,
  kos = 0,
  outcome = 'lose',
  tierIndex = 0
} = {}) => {
  const tier = cardRaidTierOf(tierIndex);
  const d = Math.max(0, Math.floor(Number(dealt) || 0));
  const k = Math.max(0, Math.min(3, Math.floor(Number(kos) || 0)));
  const raw = (d * CARD_RAID_DAMAGE.perPoint + k * CARD_RAID_DAMAGE.perKo + (outcome === 'win' ? CARD_RAID_DAMAGE.win : 0)) * tier.rate;
  const out = Math.max(0, Math.floor(raw));
  return Number.isFinite(CARD_RAID_DAMAGE.cap) && CARD_RAID_DAMAGE.cap > 0 ? Math.min(CARD_RAID_DAMAGE.cap, out) : out;
};
const cardRaidResultOf = (st, tierIndex = 0, outcome = 'lose', p = 1) => {
  const {
    dealt,
    kos,
    lifeMax
  } = cardRaidDealt(st, p);
  return {
    dealt,
    kos,
    lifeMax,
    outcome,
    tierIndex,
    damage: cardRaidDamage({
      dealt,
      kos,
      outcome,
      tierIndex
    })
  };
};
const raidXmasCardDamageOf = r => cardRaidDamage(r || {});
const CARD_LINE_SCENES = Object.freeze(['challenge', 'start', 'big', 'bigHit', 'guardMine', 'guardTheirs', 'myKo', 'theirKo', 'lastMine', 'lastTheirs', 'deckMine', 'deckTheirs', 'win', 'lose', 'winQuick']);
const CARD_LINE_FACE = Object.freeze({
  challenge: 'wink',
  start: 'happy',
  big: 'excited',
  bigHit: 'troubled',
  guardMine: 'happy',
  guardTheirs: 'surprise',
  myKo: 'crying',
  theirKo: 'excited',
  lastMine: 'troubled',
  lastTheirs: 'excited',
  deckMine: 'surprise',
  deckTheirs: 'wink',
  win: 'happy',
  lose: 'crying',
  winQuick: 'wink'
});
const CARD_BATTLE_LINES = Object.freeze({
  mua: {
    challenge: ['カードで勝負しよ！ あたし、手加減しないよ♪', '準備できた？ あたしはいつでもいけるよ！', 'まぢ楽しみすぎる！ 全力でいこ！', 'デッキ組んだ？ あたしのスピード、見せちゃうよ♪'],
    start: ['いっくよー！ 先に攻めたもん勝ちぢゃんｗ', 'よろしくね！ あたし、ガンガンいっちゃうよ♪', 'ﾜｸﾜｸ…！ 最初の一手、決めちゃお！', 'まぢ燃えてきた！ 楽しくいこ！'],
    big: ['これでどーだ！ 大技いっちゃうよ♪', 'ためたガッツ、ぜんぶ乗せぢゃんｗ', 'まとめていっけぇー！', 'ここで決めるよ！ 覚悟しててね♪'],
    bigHit: ['いったぁ…！ 今のはまぢ効いた…', 'えっ、そんなに削れるの！？ やばすぎｗ', 'うわー！ でもまだまだいけるよ！', 'ぐぬ…！ 次はあたしの番だかんね！'],
    guardMine: ['よけたー！ あたしのモンスター、すばしっこいでしょ♪', 'セーフ！ 読んでたもんね〜ｗ', '守りもバッチリぢゃん！'],
    guardTheirs: ['えー！ よけられた！？ うまっ！', 'むぅ、守られちゃった…次は当てるよ！', 'そうくるかー！ やるぢゃんｗ'],
    myKo: ['あぁっ、倒れちゃった…！ ありがと、休んでて！', 'うそー！ まだ残りのモンスターがいるもん！', 'くやしい…！ でも、ここから巻き返すよ！'],
    theirKo: ['やったー！ 1体倒したよ♪', 'よっしゃ！ この調子でいこ！', '決まったー！ ﾄﾞﾔｧ'],
    lastMine: ['あと1体…！ でもあたし、あきらめないよ！', 'ピンチすぎる…！ ここからが本番ぢゃんｗ'],
    lastTheirs: ['あと1体だね！ 一気にいっちゃうよ♪', 'ラストスパート！ 最後まで全力でいこ！'],
    deckMine: ['山札、あと少しぢゃん…！ 急がなきゃ！', 'カード残り少ない…早く決めなきゃ！'],
    deckTheirs: ['そっちの山札、もう少ないよ？ 大丈夫？', 'カード足りる…？ あたしまでﾄﾞｷﾄﾞｷしてきた！'],
    win: ['あたしの勝ちー！ めっちゃ楽しかった♪', 'やったー！ またいつでも相手するよ！', '勝っちゃった！ 次も全力でいこ！'],
    lose: [['負けたー！ でも、まぢ楽しかったよ！', 'happy'], ['強すぎぢゃんｗ もう1回やろ！', 'excited'], ['くやしー！ 次は絶対負けないからね♪', 'crying']],
    winQuick: [['あれ、もう終わり？ 次はもっと長く遊ぼ♪', 'surprise'], ['まだまだこれからだったのにー！ もう1回やろ！', 'wink']]
  },
  kiki: {
    challenge: ['カードで勝負でつか？ 喜んでお相手しまつ♪♪', '私、こう見えて火力で押すタイプなんです( ˘ω˘)', 'よろしくお願いします。全力でいきますね', '準備はいいですか？ 私はガッツをためて待ってまつ'],
    start: ['では、始めましょうか。お手柔らかに♪♪', 'じっくりためて、大きいのを当てまつね', 'どきどきしまつ…でも負けませんよ( ˘ω˘)9', 'よろしくお願いします。いい勝負にしましょうね'],
    big: ['ためた甲斐がありました。いきまつよ♪♪', 'ここは押し切りまつ…！', 'とっておき、使っちゃいますね( ˘ω˘)', 'ガッツ、ぜんぶ込めます。えいっ'],
    bigHit: ['あれま、けっこう効きました…', 'いたた…やりますね、ほんとに', 'そなのか…今のは痛かったでつ', 'まだ大丈夫です。次で取り返しまつ'],
    guardMine: ['ふふ、読んでましたよ♪♪', 'よけられました。危なかったでつ', '守りもちゃんと用意してあるんです(´ー`*)ウンウン'],
    guardTheirs: ['あれま、守られちゃいました', 'そなのか…上手ですね', 'よけられまちた…次はもっと重いのをいきまつ'],
    myKo: ['お疲れさまでした…あとは任せてくださいね', 'あれま、倒れちゃいました…', 'くやしいでつ…でも、まだ終わりませんよ'],
    theirKo: ['1体、倒しました。押し切りまつよ♪♪', 'やりました( ˘ω˘)9グッ!', 'ふふ、火力は裏切りませんね'],
    lastMine: ['残り1体…ここからが勝負でつ', '追いつめられちゃいました。でも、まだ一撃ありまつよ'],
    lastTheirs: ['あと1体ですね。最後まで気は抜きません', 'とどめ、いきまつね( ˘ω˘)'],
    deckMine: ['山札が少なくなってきました…急がないと', 'あれま、カードがもう残りわずかでつ'],
    deckTheirs: ['あれま、そちらの山札、もうそんなに減ったんでつね', 'このまま押し切りまつね( ˘ω˘)'],
    win: ['私の勝ちでつ。ありがとうございました♪♪', '火力で押し切れました( ˘ω˘)9グッ!', 'いい勝負でした。またお相手してくださいね'],
    lose: [['負けちゃいました…お強いですね', 'troubled'], ['あれま…悔しいでつ。もう1度お願いしまつ', 'crying'], ['完敗です。次はもっとためてから挑みますね(´ー`*)', 'normal']],
    winQuick: [['あれま、もう終わりでつか？ 次はゆっくりお相手しまつ♪', 'surprise'], ['今日は手札がかみ合わなかったでつか？ またいつでもどうぞ( ˘ω˘)', 'normal']]
  },
  momosuke: {
    challenge: ['カードでももに勝てると思ってる？w', 'いいよ、相手してあげる♡ 泣いても知らないよ？', '手札、ぜーんぶ見えちゃうかもよ？w', 'ももと勝負！？ 楽しませてよね♡'],
    start: ['さ、どこからいじってあげよっかな〜w', '先に言っとくけど、ももはずるいよ？♡', 'よろしくー！ すぐ終わっちゃったらごめんねw', 'ガッツ、ためすぎないほうがいいよ？ 理由はあとでね♡'],
    big: ['はい、どーん！！ これは痛いでしょw', 'とっておき出しちゃう♡', 'まとめてやっちゃうよー！！', 'ここで本気出すの、ずるくない？ ももは出すけどw'],
    bigHit: ['まって、痛すぎるんだけど！！', 'えっ、今のなに！？ すご…', 'ちょ、もものモンスターになにしてくれてんの！！', 'むかつく〜！ でも今のはうまかったw'],
    guardMine: ['残念でした〜♡ 当たらないよw', 'それ、読めてたよ？ww', 'はいセーフ！！ ももの勝ち〜'],
    guardTheirs: ['は！？ よけるのずるい！！', 'まって、それ持ってたの！？', 'むぅ…やるじゃん。ちょっとだけね'],
    myKo: ['えー！！ もものモンスターがー！！', 'やられた…覚えときなよ？w', 'ありがとね。あとはももがなんとかする！'],
    theirKo: ['1体いただき〜♡', 'はい、いっちょあがり！！w', 'よわよわじゃん？ なーんてね、次いくよ！'],
    lastMine: ['残り1体…でもここから逆転するのがももだから！！', 'まって、ピンチじゃん…！ 本気出す'],
    lastTheirs: ['あと1体だね〜♡ どうする？w', 'もう逃げられないよ？ ふふっ'],
    deckMine: ['え、ももの山札もう少ない！？', 'カードなくなる前に決めちゃお！！'],
    deckTheirs: ['山札、あとちょっとじゃん？w', 'カードなくなりそうでかわいそ〜♡ 早く降参する？w'],
    win: ['ももの勝ち〜♡ 楽しかったよ！', 'ね、言ったでしょ？ ももはずるいって！w', '勝った！！ でもけっこう強かったよ、えらいえらい♡'],
    lose: [['うそでしょ！？ …強いじゃん、すご', 'surprise'], ['むかつく〜！！ もう1回！！', 'angry'], ['負けた…今日だけは認めてあげる♡', 'wink']],
    winQuick: [['え、もう降参？ ももの勝ち〜♡ つまんないの〜w', 'wink'], ['ちょっと〜、まだ1体も倒されてないんだけど？w 次は本気で来てよね♡', 'angry']]
  },
  kyuko: {
    challenge: ['ほい！ カード勝負だねぇ。組み方なら負けないよ笑', '先まで読むタイプなんで、よろしくぅ', 'おけ〜、相手するよ。お手柔らかにね笑', '俺のデッキ、安い技ばっかりだけど強いよぉ'],
    start: ['ほい、始めよっか。ガッツの数え合いだねぇ', 'まずは様子見から…なんてね笑', 'よろしくお願いします笑 楽しもうねぇ', '手札とガッツの損得、ちゃんと数えるよw'],
    big: ['ここは使いどころだねぇ。いくよ笑', 'ほい！ これで一気にいけるはず', '計算どおり…たぶんw', 'まとめて当てるのが効率いいからねぇ'],
    bigHit: ['うぇ、そこ狙うかぁ', 'いたた、見立てが甘かったかも笑', 'うわ、それは計算外だぁ', 'やるねぇ。でもまだ取り返せるよw'],
    guardMine: ['ほい、読めてた笑', '守りはちゃんと残してあるんだよねぇ', 'それ来ると思ったw'],
    guardTheirs: ['あら、よけられたぁ', 'おけ、そっちも守り持ってたかぁ笑', 'ぐぬぬぬ…今のは読まれてた'],
    myKo: ['ありがとん、休んでて笑', '1体やられたかぁ。まぁ、なんとかなる', 'ごめんよぉ😭 残りで取り返すから'],
    theirKo: ['ほい、1体！ いい感じだねぇ', '狙いどおりw', 'おけ〜、次いこ次'],
    lastMine: ['残り1体かぁ。ここからが腕の見せどころだねぇ笑', 'まだ勝ち筋あるよ。たぶんw'],
    lastTheirs: ['あと1体。落ち着いていくよぉ', 'ここで焦らないのが大事なんだよねぇ笑'],
    deckMine: ['山札、思ったより減ってるなぁ笑', 'カード切れ、気をつけないとだぁ'],
    deckTheirs: ['そっちの山札、もう少ないねぇ', '山札が切れたら負けだから、数えといたほうがいいよw'],
    win: ['ほい、俺の勝ち！ ありがとん笑', '計算どおり…ってことにしといて笑', 'いい勝負だったねぇ。またやろw'],
    lose: [['ぐぬぬぬ…負けたぁ', 'angry'], ['見立てがずれてたかぁ🥲 強いねぇ', 'troubled'], ['おけ、組み方から考え直すよw', 'normal']],
    winQuick: [['ほい、今回は早かったねぇ。組み直してまたおいで笑', 'normal'], ['あらら、まだ序盤だったのに〜。次はゆっくりやろw', 'wink']]
  },
  dra: {
    challenge: ['おでとカード勝負か。守りの固さ、見せてやるからな', 'ふむ、いいよ。膝以外も固いってとこ見せるわ', 'よろしくな。カードの組み合わせで勝つのが、おでのやり方だよ', 'えへへ、手札は見せないよ。隠しごとは得意なんだ'],
    start: ['さて、始めるか。焦らずいこうな', 'まずは守りを固めるとこからだな', 'おで、意外とねばるよ', 'よろしく頼むよ。長い勝負になるかもな'],
    big: ['ここは出しどころだな。いくぞ', 'ためてたぶん、ワイがぜんぶ使うわ', 'たまには攻めるのも気持ちいいからな', 'まとめていくぞ。覚悟しろよ'],
    bigHit: ['いてて…膝にきたわ', 'わぁ、今のはでかいな…', 'ふむ、そこを突くか。やるな', '痛いのは嫌いなんだよなぁ…えへへ'],
    guardMine: ['ほらな、固いだろ？ えへへ', '守りは手放さない主義なんだよ', 'ふむ、読みどおりだな'],
    guardTheirs: ['わぁ、守られたか。なるほどな', 'たしかに、そう来るよな', 'そっちも守り持ってたか。固いな'],
    myKo: ['すまんな…あとはおでが引き受けるからな', 'わぁ、倒れちまった…', 'ここからは慎重にいかないとだな'],
    theirKo: ['1体いただいたよ', 'ふむ、仕組みどおりだな', 'よし、この調子でいくからな'],
    lastMine: ['残り1体か…でも、ねばるのは得意なんだよ', '追いつめられたな。ここからが見せどころだわ'],
    lastTheirs: ['あと1体だな。最後まで気は抜かないからな', 'ワイがここで決めさせてもらうわ'],
    deckMine: ['山札が心もとないな…', 'わぁ、カードが残り少ないわ。急がないとな'],
    deckTheirs: ['そっちの山札、もう少ないよ。数えといたほうがいいぞ', '山札切れも負けだからな。覚えとくといいよ'],
    win: ['おでの勝ちだな。えへへ、ありがとな', 'ふむ、守り勝ちってやつだな', 'いい勝負だったよ。また相手してくれよな'],
    lose: [['わぁ、負けたか…強いな、ほんとに', 'surprise'], ['負けたわ…おでなんか膝しか取り柄ないからな。えへへ', 'troubled'], ['たしかに、今日はそっちが一枚上だったな', 'normal']],
    winQuick: [['ふむ、今日はここまでか。また相手してくれよな', 'normal'], ['えへへ、おでの守り、まだ崩されてないぞ。次はがんばれよな', 'happy']]
  },
  atsu: {
    challenge: ['カード勝負ね。とりあえず全力でいこ笑', 'いいね、受けて立つよ( *\'ω\'*)ノ', '今日は最後まで本気な笑', 'まとめて押し込むのが俺のやり方だから笑', 'これでもモンスター甲子園に出たことあるんだよね笑'],
    start: ['よろしく！ 楽しもうぜ笑', 'まずは場を見るわ！', 'まじで手加減しないからな笑', 'いくよ！ 最後まで集中な！'],
    big: ['まとめていくぞ！', 'とりあえず全員に当てとくわ笑', 'ここ、押し込むとこだよな！', 'やっぱこれでしょ笑', 'この流れ、大会でよくやったやつ！'],
    bigHit: ['いった…まじで効いたわ笑', 'てか、それ強すぎない！？', 'やるじゃん…！', '次で取り返すわ笑'],
    guardMine: ['読めてたよ笑', '当たらないって！', 'いいね、守り決まった笑'],
    guardTheirs: ['よけられたか…やるね笑', 'まじか、それ持ってたの！？', 'しゃあない、次いこ！'],
    myKo: ['ごめん、ありがとな…！', 'まじか…でもまだいける笑', 'ここから取り返すぞ！'],
    theirKo: ['弱ってたの、見逃さないよ笑', 'いいね、1体！', '1体、もらった！'],
    lastMine: ['残り1体ね…ここからが面白いんだよ笑', 'まだ終わってないからな！'],
    lastTheirs: ['あと1体！ 押し込むぞ！', 'ここで決めるわ笑'],
    deckMine: ['山札少ないな…急ぐか笑', 'カードもう残りわずかじゃん…！'],
    deckTheirs: ['山札、もう少ないじゃん…焦ってる？笑', 'そろそろ山札が尽きるな！ 押し込むぞ！'],
    win: ['俺の勝ち！ いい勝負だった笑', '楽しかった！ 次は上の難易度でやろうぜ笑', 'いいね、また相手してな！'],
    lose: [['負けた…まじで強いじゃん笑', 'happy'], ['やるね！ 次は俺が勝つからな笑', 'excited'], ['しゃあない、俺の負け！ もう1回やろ！', 'wink']],
    winQuick: [['え、もう終わり？ 次は最後までやろうぜ笑', 'surprise'], ['今日は俺のペースだったな笑 また相手してな！', 'wink']]
  },
  sorashido: {
    challenge: [['カード勝負ですね。受けて立ちます！', 'wink'], ['対戦しましょう！ 攻略まとめ、もう頭に入ってます笑', 'happy'], ['手加減なしでいきます！ 勝ち負けは本気なので笑', 'excited'], ['どんなデッキでくるか、楽しみすぎます笑', 'wink']],
    start: [['デッキは組み直してきました。今日の自分は強いですよ笑', 'happy'], ['よろしくお願いします！ 様子見・・・と見せかけて攻めます笑', 'wink'], ['いきます！ 最初の1手が大事なんですよね', 'excited'], ['三線みたいに、気持ちよく勝ちたいですね笑', 'happy'], ['オリヒメみたいに、きれいに勝ちたいです・・・！', 'happy']],
    big: [['うぉぉぉ！ ここで大技いきます！', 'excited'], ['ガッツをためておいた甲斐がありました笑', 'happy'], ['この流れ、攻略まとめに書いておきます笑', 'wink'], ['読みどおり！ 一気に押し込みます！', 'excited']],
    bigHit: [['今のは効きました・・・！笑', 'surprise'], ['うわ、それ持ってたんですか！？ やられました笑', 'surprise'], ['痛っ・・・でも次の手はもう考えてあります', 'troubled'], ['なんくるないさ〜。まだ巻き返せます笑', 'normal']],
    guardMine: [['その手、読めてました！', 'happy'], ['守り、残しておいて正解でした笑', 'wink'], ['はい、よけました！ 計算どおりです笑', 'excited']],
    guardTheirs: [['そこで守るんですか・・・！', 'surprise'], ['読みが深いですね・・・やりますね笑', 'troubled'], ['次は守りにくい手でいきます！', 'normal']],
    myKo: [['ごめん・・・あとは自分が取り返します！', 'crying'], ['ここで倒れるのか・・・！笑', 'surprise'], ['まだまだ！ 作戦はここからです！', 'angry']],
    theirKo: [['よし！ 1体いただきました！', 'excited'], ['弱ってたの、見逃さないですよ笑', 'wink'], ['よし！ 計算どおりです笑', 'happy']],
    lastMine: [['残り1体・・・ここからひっくり返すのが楽しいんですよ笑', 'troubled'], ['なんくるないさ〜。最後の1体に託します！', 'troubled']],
    lastTheirs: [['あと1体！ 最後まで読み切ります！', 'excited'], ['詰めの手順、もう見えてます笑', 'wink']],
    deckMine: [['山札やばい・・・！ 急がないと笑', 'surprise'], ['ガッツにしすぎました・・・計算ミスです笑', 'troubled']],
    deckTheirs: [['そっちの山札、もう少ないですよね？笑', 'wink'], ['山札切れも勝ち筋のひとつですからね！', 'happy']],
    win: [['読みどおり！ いい勝負でした笑', 'happy'], ['作戦がきれいにはまりました！ もう1戦だけやりましょう笑', 'excited'], ['楽しかったです！ 気づいたら朝になりそうです笑', 'wink'], ['うぉぉぉ！ オリヒメにも見せたかったです笑', 'excited']],
    lose: [['そこでそれですか・・・！ 悔しいですけど、今のはうまいです', 'crying'], ['完敗です！ 今の対戦、攻略まとめにして研究します笑', 'troubled'], ['なんくるないさ〜。次はデッキを組み直してきます笑', 'happy']],
    winQuick: [['え、もう終わりですか！？ ここからが本番だったのに笑', 'surprise'], ['今回は手札がかみ合わなかった感じですかね・・・！ 次はがっつりやりましょう笑', 'wink']]
  },
  erubin: {
    challenge: [['カード勝負、いいね！ こっちに来てから、すっかりはまってるんだよね笑', 'happy'], ['今日はどの組み方でいこうかな🤔 いくつか持ってきたんだよね', 'wink'], ['対戦しよっか。手加減はしないけど、それでもよいかな？笑', 'wink'], ['デュラハンの出番だね。よろしくお願いします☺️', 'happy']],
    start: [['よろしくね！ 楽しくいこう笑', 'happy'], ['おけ！ まずは様子を見ながらいくね', 'normal'], ['焦らずじっくりいくよ。それが大事だよね', 'wink'], ['さぁ、始めよっか。デュラハン、頼んだよ', 'excited']],
    big: [['ここは大きいのいくね！ 大丈夫かな？笑', 'excited'], ['ためといてよかった。いくよー！', 'excited'], ['剣さばき、ちゃんと見ててね笑', 'wink'], ['ここで決めにいくよ。おっけー！', 'happy']],
    bigHit: [['いたた…今のはしっかり効いたね💦', 'troubled'], ['おお、さすが！ 今の一撃はうまいね', 'surprise'], ['うわ、それ持ってたのか笑 やられたなぁ', 'surprise'], ['まだ大丈夫。ここから立て直すよ', 'normal']],
    guardMine: [['よし、受け止めた！ 守りを残しといてよかった☺️', 'happy'], ['その手は読めてたかな笑', 'wink'], ['おけ！ ここはしっかり守れたね', 'happy']],
    guardTheirs: [['えっ、そこで守るんだ！ さすがだね', 'surprise'], ['うまくかわされたなぁ。次は別の手でいくね', 'troubled'], ['読まれてたか笑 なかなかやるね', 'normal']],
    myKo: [['ごめんね…よく頑張ってくれたよ', 'crying'], ['うーん、ここで倒れるか…まだ仲間がいるからね', 'troubled'], ['悔しいな。でも、ここからが本番だよね', 'angry']],
    theirKo: [['よし、1体いただくね！', 'excited'], ['いい流れだね。このままいこう笑', 'happy'], ['ごめんね、そこは見逃せなかったw', 'wink']],
    lastMine: [['残り1体か…落ち着いていけば、まだいけるよね', 'troubled'], ['最後の1体に託すよ。頼んだよ', 'troubled']],
    lastTheirs: [['あと1体だね。最後まで気は抜かないよ', 'excited'], ['いよいよだね。丁寧にいこう', 'wink']],
    deckMine: [['あれ、山札がもう少ないね💦 ちょっと急がないと', 'surprise'], ['ガッツにしすぎたかな…計算ミスだw', 'troubled']],
    deckTheirs: [['そっちの山札、だいぶ減ってるけど大丈夫かな？', 'wink'], ['山札の残りも、ちゃんと見てるからね笑', 'happy']],
    win: [['楽しかったー！ いい勝負だったね☺️', 'happy'], ['勝てた！ 組み方がうまくはまったね笑', 'excited'], ['またやろうね。次はどの組み方でいこうかな🤔', 'wink']],
    lose: [['負けちゃった笑 さすがだね、強かった！', 'happy'], ['くやしいなぁ。デッキ、組み直してくるね', 'troubled'], ['お見事！ 今の勝ち方、勉強になったよ', 'normal']],
    winQuick: [['あれ、もう終わり？ 次はゆっくり遊ぼうね☺️', 'surprise'], ['今日は手札がきびしかったかな🤔 またやろうね', 'normal']]
  }
});
const CARD_LINE_PER_TURN = 2;
const cardPickLine = (who, scene, lastByScene, rand = Math.random) => {
  const list = (CARD_BATTLE_LINES[who] || CARD_BATTLE_LINES.mua)[scene] || [];
  if (!list.length) return null;
  const last = lastByScene ? lastByScene[scene] : undefined;
  const pool = list.length > 1 ? list.map((_, i) => i).filter(i => i !== last) : [0];
  const i = pool[Math.floor(rand() * pool.length)];
  const entry = list[i];
  const [text, face] = Array.isArray(entry) ? entry : [entry, CARD_LINE_FACE[scene] || 'normal'];
  return {
    scene,
    index: i,
    text,
    face
  };
};
const cardLineSceneOf = (db, before, after, cpu) => {
  const me = cpu,
    you = 1 - cpu;
  const evs = after.events || [];
  if (after.winner !== null && before.winner === null) return after.winner === me ? 'win' : 'lose';
  const alive = (st, p) => st.players[p].mons.filter(m => !m.ko).length;
  if (alive(after, me) === 1 && alive(before, me) > 1) return 'lastMine';
  if (alive(after, you) === 1 && alive(before, you) > 1) return 'lastTheirs';
  if (evs.some(e => e.t === 'ko' && e.p === me)) return 'myKo';
  if (evs.some(e => e.t === 'ko' && e.p === you)) return 'theirKo';
  const use = evs.find(e => e.t === 'use' && e.p === me);
  if (use) {
    const c = cardOf(db, use.cards[0]);
    const cost = use.cards.reduce((s, n) => s + ((cardOf(db, n) || {}).guts || 0), 0);
    if (c && (cost >= 5 || cardHasEff(c, 'area'))) return 'big';
  }
  if (evs.some(e => e.t === 'hit' && e.p === me && e.dmg >= 3 && !e.self)) return 'bigHit';
  const hitEv = evs.find(e => e.t === 'hit' && (e.evaded || e.guarded) && !e.self && !e.reflect);
  if (hitEv) return hitEv.p === me ? 'guardMine' : 'guardTheirs';
  if (after.players[me].deck.length <= 10 && before.players[me].deck.length > 10) return 'deckMine';
  if (after.players[you].deck.length <= 10 && before.players[you].deck.length > 10) return 'deckTheirs';
  return null;
};
const CARD_TALK_URL = `${typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : ''}/functions/v1/card-assistant-talk`;
const CARD_TALK_KEY = CARD_SAVE_KEYS.aiTalk;
const CARD_TALK_MOMENTS = Object.freeze(['big', 'bigHit', 'myKo', 'theirKo', 'lastMine', 'lastTheirs', 'comeback', 'comebackTheirs']);
const CARD_TALK_MOMENT_PER_GAME = 5;
const CARD_TALK_WAIT_MS = Object.freeze({
  moment: 2500,
  after: 6000,
  deck: 12000
});
const CARD_TALK_DECK_SORRY = 'いまはうまく相談にのれないみたい…。少しあとで、もう1度聞いてね';
const CARD_TALK_FACES = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
const cardTalkOpen = () => {
  try {
    if (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.cardAssistantTalk === true) return true;
  } catch (e) {}
  try {
    return typeof localStorage !== 'undefined' && typeof DEBUG_UNLOCK_KEY !== 'undefined' && localStorage.getItem(DEBUG_UNLOCK_KEY) === '1';
  } catch (e) {
    return false;
  }
};
const cardNormalizeAiTalk = v => ({
  on: !(v && typeof v === 'object' && !Array.isArray(v) && v.on === false)
});
let cardAiTalkState = {
  on: true
};
const cardAiTalkOn = () => cardTalkOpen() && cardAiTalkState.on;
const cardLoadAiTalk = async () => {
  try {
    cardAiTalkState = cardNormalizeAiTalk(await storeGet(CARD_TALK_KEY, null));
  } catch (e) {
    cardAiTalkState = {
      on: true
    };
  }
  return cardAiTalkState;
};
const cardSaveAiTalk = async on => {
  cardAiTalkState = {
    on: !!on
  };
  try {
    await storeSet(CARD_TALK_KEY, cardAiTalkState);
  } catch (e) {}
  return cardAiTalkState;
};
const cardTalkSamples = (who, scene) => ((CARD_BATTLE_LINES[who] || {})[scene] || []).map(e => Array.isArray(e) ? e[0] : e).slice(0, 6);
const cardTalkFetch = async (kind, {
  who,
  facts,
  samples = []
}) => {
  if (!cardAiTalkOn() || typeof fetch === 'undefined') return null;
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (ac) ac.abort();
  }, CARD_TALK_WAIT_MS[kind] || 3000);
  try {
    const breederId = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
    const r = await fetch(CARD_TALK_URL, {
      method: 'POST',
      headers: typeof SB_HEADERS !== 'undefined' ? SB_HEADERS : {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        kind,
        breederId: breederId || 'unknown',
        assistantId: who,
        facts,
        samples
      }),
      signal: ac ? ac.signal : undefined
    });
    const res = r.ok ? await r.json() : null;
    if (!res || res.ok !== true || res.kind !== 'reply' || typeof res.text !== 'string' || !res.text.trim()) return null;
    return {
      text: res.text.trim().slice(0, kind === 'deck' ? 200 : 80),
      face: CARD_TALK_FACES.includes(res.expression) ? res.expression : 'normal',
      picks: Array.isArray(res.picks) ? res.picks : []
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const cardTalkAlive = (st, p) => st.players[p].mons.filter(m => !m.ko).length;
const cardTalkLead = (st, cpu) => cardTalkAlive(st, cpu) - cardTalkAlive(st, 1 - cpu);
const cardTalkComebackScene = (before, after, cpu) => {
  const a = cardTalkLead(before, cpu),
    b = cardTalkLead(after, cpu);
  if (a < 0 && b > 0) return 'comeback';
  if (a > 0 && b < 0) return 'comebackTheirs';
  return null;
};
const cardTalkPlayerStyle = (db, st, p) => {
  const used = (st.log || []).filter(x => (x.kind === 'use' || x.kind === 'guard') && x.p === p).flatMap(x => x.cards || []).map(no => cardOf(db, no)).filter(Boolean);
  if (used.length < 3) return '';
  const share = f => used.filter(f).length / used.length;
  if (share(c => c.kind === 'blk' || c.kind === 'dge') >= 0.4) return '守り型';
  if (share(c => cardHasEff(c, 'area')) >= 0.3) return '全体攻撃型';
  if (share(c => (c.guts || 0) >= 5) >= 0.3) return '大技型';
  if (share(c => c.kind === 'pow' || c.kind === 'int') >= 0.6) return '攻撃型';
  return 'バランス型';
};
const cardTalkMomentFacts = (db, after, cpu, scene) => {
  const use = (after.events || []).find(e => e.t === 'use');
  const user = use && use.mon >= 0 ? after.players[use.p].mons[use.mon] : null;
  const c = use ? cardOf(db, use.cards[0]) : null;
  return {
    scene,
    turn: after.turn,
    myAlive: cardTalkAlive(after, cpu),
    theirAlive: cardTalkAlive(after, 1 - cpu),
    card: c ? c.name : '',
    monster: user ? user.name : ''
  };
};
const cardTalkAfterFacts = (db, st, {
  cpu,
  outcome,
  level,
  comeback
}) => {
  if (!st) return null;
  const helper = outcome === 'win' ? 'lose' : outcome === 'surrender' ? 'surrender' : 'win';
  const winner = st.winner !== null && st.winner !== undefined ? st.winner : outcome === 'win' ? 1 - cpu : cpu;
  const last = (st.log || []).slice().reverse().find(x => x.kind === 'use' && x.p === winner);
  const c = last ? cardOf(db, (last.cards || [])[0]) : null;
  const reason = outcome === 'surrender' ? 'surrender' : /山札/.test(st.reason || '') ? 'deck' : 'ko';
  return {
    outcome: helper,
    reason,
    turn: st.turn,
    myAlive: cardTalkAlive(st, cpu),
    theirAlive: cardTalkAlive(st, 1 - cpu),
    card: c ? c.name : '',
    decisiveBy: c ? winner === cpu ? 'me' : 'you' : null,
    comeback: !!comeback,
    playerStyle: cardTalkPlayerStyle(db, st, 1 - cpu),
    level: typeof CARD_LEVEL_LABEL !== 'undefined' && CARD_LEVEL_LABEL[level] || ''
  };
};
const cardTalkDeckFacts = (db, deck, collection) => {
  const mons = (deck.monsters || []).map(no => cardMonsterOf(db, no)).filter(Boolean);
  const inDeck = {};
  (deck.cards || []).forEach(no => {
    inDeck[no] = (inDeck[no] || 0) + 1;
  });
  const kinds = {
    pow: 'ちから',
    int: 'かしこさ',
    spe: '特殊',
    dge: '回避',
    blk: '防御'
  };
  const userName = u => u === 'any' ? '全モンスター' : u === 'breeder' ? 'ブリーダー' : (Object.values(db.monsters).find(m => m.species === u && !m.main) || {}).name || u;
  const cards = Object.values(db.cards).filter(c => c.ready && (c.user === 'any' || c.user === 'breeder' || mons.some(m => cardUsableBy(c, m)))).map(c => {
    const have = Math.floor(Number((collection || {})[c.no]) || 0);
    const sameName = inDeck[c.no] || 0;
    const room = cardDeckAddReason(db, {
      monsters: deck.monsters || [],
      cards: deck.cards || []
    }, c.no, collection) ? 0 : Math.max(0, Math.min(CARD_DECK_COPY_MAX - sameName, have - (inDeck[c.no] || 0), CARD_BATTLE_DECK_SIZE - (deck.cards || []).length));
    return {
      no: c.no,
      name: c.name,
      kind: kinds[c.kind] || c.kind,
      user: userName(c.user),
      guts: c.guts || 0,
      damage: Number.isFinite(c.damage) ? c.damage : null,
      text: String(c.text || '').slice(0, 90),
      room
    };
  }).filter(c => c.room > 0).slice(0, 200);
  const count = {};
  (deck.cards || []).forEach(no => {
    const c = cardOf(db, no);
    if (c) count[kinds[c.kind] || c.kind] = (count[kinds[c.kind] || c.kind] || 0) + 1;
  });
  const topKinds = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${k}${n}枚`).join('・');
  return {
    monsters: mons.map(m => m.name),
    deckCount: (deck.cards || []).length,
    deckSize: CARD_BATTLE_DECK_SIZE,
    cards,
    topKinds
  };
};
const cardTalkCheckPicks = (db, deck, collection, picks) => {
  const facts = cardTalkDeckFacts(db, deck, collection);
  const room = new Map(facts.cards.map(c => [c.no, c]));
  const seen = new Set();
  return (Array.isArray(picks) ? picks : []).filter(p => p && room.has(String(p.no)) && !seen.has(String(p.no)) && seen.add(String(p.no))).slice(0, 6).map(p => ({
    no: String(p.no),
    name: room.get(String(p.no)).name,
    reason: String(p.reason || '').slice(0, 30)
  }));
};
const CARD_AI_RECIPE_KEY = CARD_SAVE_KEYS.aiRecipe;
const CARD_AI_RECIPE2_KEY = CARD_SAVE_KEYS.aiRecipe2;
const CARD_AI_DECK_KEY = CARD_SAVE_KEYS.aiDeck;
const CARD_AI_HISTORY_KEY = CARD_SAVE_KEYS.aiDeckHistory;
const CARD_AI_HISTORY_MAX = 10;
const CARD_AI_RENAME_SHARE = 0.8;
const CARD_AI_DECK_GAMES = 10;
const CARD_AI_DECK_SLOTS = 3;
const CARD_AI_DECK_WAIT_MS = 16000;
const CARD_AI_DECK_MAIN = 0.6;
const CARD_AI_DECK_JITTER = 0.25;
const CARD_AI_DECK_NAME_MAX = 12;
const CARD_AI_DECK_LINE_MAX = 60;
const CARD_AI_FACE_SHARE_MAX = 0.4;
const CARD_AI_FACE_TRIO_DIFF = 2;
const CARD_AI_FACE_IDS = Object.freeze(['oshi', 'suki', 'sugao']);
const CARD_AI_FACE_SLOTS = Object.freeze(['oshi', 'suki', 'yoso', 'honne']);
const CARD_AI_FACE_LABEL = Object.freeze({
  oshi: '推し',
  suki: '好き',
  sugao: '素顔'
});
const cardAiFaceOf = s => typeof s === 'string' && CARD_AI_FACE_IDS.includes(s) ? s : null;
const CARD_AI_FACES = Object.freeze({
  mua: {
    oshi: {
      lead: 'mocchi',
      style: 'normal',
      name: '剣士モッチーの1番乗り'
    },
    suki: {
      lead: 'joker',
      words: ['イブリス'],
      style: 'normal',
      name: 'イブリスとちょい悪ナイト'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: null,
      style: 'attack',
      name: 'ノリだけで全力突破'
    }
  },
  kiki: {
    oshi: {
      lead: 'golem',
      style: 'normal',
      name: 'ゴーレムの一撃'
    },
    suki: {
      lead: 'tiger',
      style: 'normal',
      name: 'ライガーの桜吹雪'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: null,
      style: 'attack',
      name: 'ぜんぶ必殺技でつ'
    }
  },
  momosuke: {
    oshi: {
      lead: 'metalner',
      style: 'normal',
      name: 'メタルナーの銀ピカライブ'
    },
    suki: {
      lead: 'mew',
      style: 'normal',
      name: 'ニャーとおやすみソング'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: null,
      style: 'attack',
      name: 'ぜんぶ見せ場♡'
    }
  },
  dra: {
    oshi: {
      lead: 'zilla',
      style: 'normal',
      name: 'グジラとどっしり行進'
    },
    suki: {
      lead: 'suezo',
      style: 'normal',
      name: 'スエゾーのギャグ劇場'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: 'golem',
      style: 'attack',
      name: 'おでの大ぶり勝負'
    }
  },
  atsu: {
    oshi: {
      lead: 'dragon',
      style: 'normal',
      name: 'ドラゴンで正面突破'
    },
    suki: {
      lead: 'mocchi',
      style: 'normal',
      name: 'モッチーに続け'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: 'ghost',
      style: 'normal',
      name: 'こっそり奇襲作戦'
    }
  },
  kyuko: {
    oshi: {
      lead: 'mew',
      style: 'normal',
      name: 'ニャーの気まぐれ一手'
    },
    suki: {
      lead: 'pixie',
      style: 'normal',
      name: 'ピクシーのわがまま作戦'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: null,
      style: 'attack',
      name: '直感だけで全部いく'
    }
  },
  sorashido: {
    oshi: {
      lead: 'hare',
      style: 'normal',
      name: 'ハムで大混乱'
    },
    suki: {
      lead: 'kyubi',
      style: 'normal',
      name: 'キュービの推し活'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: null,
      style: 'attack',
      name: '表なしの一発勝負'
    }
  },
  erubin: {
    oshi: {
      lead: 'durahan',
      style: 'guard',
      name: 'デュラハンの盾の陣'
    },
    suki: {
      lead: 'pixie',
      style: 'normal',
      name: 'ピクシーの応援団'
    },
    yoso: {
      lead: null,
      style: 'normal'
    },
    honne: {
      lead: null,
      style: 'attack',
      name: 'たまには剣だけで'
    }
  }
});
const CARD_AI_HONNE_LV = 4;
const CARD_AI_MOOD_FACE = Object.freeze({
  eager: 'oshi',
  happy: 'suki',
  lonely: 'suki',
  restless: 'sugao',
  sulky: 'sugao'
});
const cardAiDeckIsObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const cardAiDeckText = (v, max) => {
  if (typeof v !== 'string') return null;
  const t = v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
  return t || null;
};
const cardAiDeckEntryOf = (raw, db) => {
  if (!cardAiDeckIsObj(raw)) return null;
  const at = Number.isFinite(raw.at) && raw.at > 0 ? Math.floor(raw.at) : 0;
  let plan = null;
  if (db && cardAiDeckIsObj(raw.plan)) {
    const c = cardAiPlanClean(db, raw.plan);
    if (c) {
      const nos = (Array.isArray(raw.plan.prefer) ? raw.plan.prefer : []).filter(no => typeof no === 'string' && db.cards[no] && c.prefer.includes(db.cards[no].name));
      const seen = new Set();
      plan = {
        prefer: nos.filter(no => !seen.has(db.cards[no].name) && seen.add(db.cards[no].name)),
        field: c.field.slice(),
        habit: {
          ...c.habit
        }
      };
    }
  }
  const since = Number.isFinite(raw.since) && raw.since > 0 ? Math.floor(raw.since) : at;
  const style = cardAiStyleOf(raw.style);
  return {
    plan,
    name: cardAiDeckText(raw.name, CARD_AI_DECK_NAME_MAX),
    line: cardAiDeckText(raw.line, CARD_AI_DECK_LINE_MAX),
    at,
    since,
    ai: raw.ai === true,
    ...(style ? {
      style
    } : {}),
    ...(raw.wish === true ? {
      wish: true
    } : {})
  };
};
const cardAiDeckCount = (x, max) => Number.isInteger(x) && x >= 0 ? Math.min(max, x) : 0;
const cardNormalizeAiRecipe = (raw, today, db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null) => {
  const v = cardAiDeckIsObj(raw) ? raw : {};
  const sameDay = typeof v.day === 'string' && v.day === today;
  const perWho = {};
  const src = cardAiDeckIsObj(v.perWho) ? v.perWho : {};
  for (const who of Object.keys(src)) {
    if (!CARD_AI_DECKS[who] || !cardAiDeckIsObj(src[who])) continue;
    const w = src[who];
    const decks = {};
    const ds = cardAiDeckIsObj(w.decks) ? w.decks : {};
    for (const st of CARD_AI_STYLE_IDS) {
      const e = cardAiDeckEntryOf(ds[st], db);
      if (e) decks[st] = e;
    }
    perWho[who] = {
      met: w.met === true,
      gamesSince: cardAiDeckCount(w.gamesSince, 9999),
      slotsDone: sameDay ? cardAiDeckCount(w.slotsDone, CARD_AI_DECK_SLOTS) : 0,
      decks
    };
  }
  return {
    v: 1,
    day: typeof today === 'string' ? today : '',
    perWho
  };
};
const cardNormalizeAiRecipe2 = (raw, today, v1raw = null, db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null) => {
  if (!cardAiDeckIsObj(raw)) {
    const old = cardNormalizeAiRecipe(v1raw, today, db);
    const perWho = {};
    for (const [who, w] of Object.entries(old.perWho)) perWho[who] = {
      met: w.met,
      gamesSince: w.gamesSince,
      slotsDone: w.slotsDone,
      decks: {}
    };
    return {
      v: 2,
      day: typeof today === 'string' ? today : '',
      perWho
    };
  }
  const sameDay = typeof raw.day === 'string' && raw.day === today;
  const perWho = {};
  const src = cardAiDeckIsObj(raw.perWho) ? raw.perWho : {};
  for (const who of Object.keys(src)) {
    if (!CARD_AI_DECKS[who] || !cardAiDeckIsObj(src[who])) continue;
    const w = src[who];
    const decks = {};
    const ds = cardAiDeckIsObj(w.decks) ? w.decks : {};
    for (const slot of CARD_AI_FACE_SLOTS) {
      const e = cardAiDeckEntryOf(ds[slot], db);
      if (e) decks[slot] = e;
    }
    perWho[who] = {
      met: w.met === true,
      gamesSince: cardAiDeckCount(w.gamesSince, 9999),
      slotsDone: sameDay ? cardAiDeckCount(w.slotsDone, CARD_AI_DECK_SLOTS) : 0,
      decks
    };
  }
  return {
    v: 2,
    day: typeof today === 'string' ? today : '',
    perWho
  };
};
const cardNormalizeAiDeck = v => ({
  on: !(cardAiDeckIsObj(v) && v.on === false)
});
const cardAiDeckSlotTimes = (day, seedKey = '') => {
  const start = Date.parse(`${day}T04:00:00+09:00`);
  if (!Number.isFinite(start)) return [];
  const rnd = cardAiSeededRand(`aideck:${seedKey}:${day}`);
  const span = 8 * 3600 * 1000;
  return [...Array(CARD_AI_DECK_SLOTS).keys()].map(i => start + i * span + Math.floor(rnd() * span));
};
const cardAiDeckSlotsPassed = (times, now) => times.filter(t => t <= now).length;
const cardAiDeckDue = (w, passed) => {
  if (!w || !w.met) return null;
  if (w.gamesSince >= CARD_AI_DECK_GAMES) return 'games';
  if (w.slotsDone < passed) return 'slot';
  return null;
};
const cardAiDeckOldest = (w, sugao = 'yoso') => {
  const decks = w && w.decks || {};
  const slots = ['oshi', 'suki', sugao === 'honne' ? 'honne' : 'yoso'];
  return slots.slice().sort((a, b) => (decks[a] && decks[a].at || 0) - (decks[b] && decks[b].at || 0))[0];
};
const cardAiDeckJitter = (prev, {
  cands,
  fields,
  range,
  rnd
}) => {
  const R = CARD_AI_PLAN_RANGE;
  const habit = {};
  for (const [k, [lo, hi]] of Object.entries(range || {})) {
    const base = prev && prev.habit && Number.isFinite(prev.habit[k]) ? prev.habit[k] : (lo + hi) / 2;
    const v = base + (rnd() * 2 - 1) * CARD_AI_DECK_JITTER * (hi - lo);
    habit[k] = Math.round(Math.min(hi, Math.max(lo, v)) * 100) / 100;
  }
  const pool = (cands || []).map(c => c.no);
  let prefer = (prev && Array.isArray(prev.prefer) ? prev.prefer : []).filter(no => pool.includes(no));
  if (!prefer.length) prefer = pool.slice(0, Math.min(R.prefer[1], 6));
  const swaps = 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < swaps; i++) {
    const out = pool.filter(no => !prefer.includes(no));
    if (!out.length || !prefer.length) break;
    prefer[Math.floor(rnd() * prefer.length)] = out[Math.floor(rnd() * out.length)];
  }
  prefer = [...new Set(prefer)].slice(0, R.prefer[1]);
  const fs = fields || [];
  let field = prev && Array.isArray(prev.field) ? prev.field.filter(n => fs.includes(n)).slice(0, R.field[1]) : [];
  if (fs.length && (!field.length || rnd() < 0.3)) field = [fs[Math.floor(rnd() * fs.length)]];
  return {
    prefer,
    field,
    habit
  };
};
const cardAiFaceMaterial = who => {
  let m = null;
  try {
    m = typeof assistantLifeCardMaterial === 'function' ? assistantLifeCardMaterial(who) : null;
  } catch (_) {
    m = null;
  }
  const ok = cardAiDeckIsObj(m);
  return {
    friendLv: ok && Number.isFinite(m.friendLv) ? m.friendLv : null,
    mood: ok && typeof m.mood === 'string' ? m.mood : null,
    face: ok ? cardAiFaceOf(m.face) : null
  };
};
const cardAiFaceSugaoSide = mat => mat && Number.isFinite(mat.friendLv) && mat.friendLv >= CARD_AI_HONNE_LV ? 'honne' : 'yoso';
const cardAiFaceMain = mat => mat ? mat.face || cardAiFaceOf(CARD_AI_MOOD_FACE[mat.mood]) || null : null;
const cardAiFaceSlotOf = (face, side = 'yoso') => face === 'sugao' ? side === 'honne' ? 'honne' : 'yoso' : cardAiFaceOf(face);
const cardAiFaceLineOf = m => String(m.wave) === 'hybrid' ? m.main : m.species;
const CARD_AI_FACE_ORDERS = Object.freeze([['sugao', 'oshi', 'suki'], ['oshi', 'suki', 'sugao'], ['sugao', 'suki', 'oshi'], ['suki', 'oshi', 'sugao'], ['oshi', 'sugao', 'suki'], ['suki', 'sugao', 'oshi']]);
const cardAiFaceGroupsBy = (db, who, order) => {
  const t = CARD_AI_FACES[who] || CARD_AI_FACES.mua;
  const mons = Object.values(db.monsters).filter(m => m.ready !== false && !m.dexOnly && !m.variant && String(m.wave) !== 'hybrid');
  const lines = [...new Set(mons.map(m => m.species))];
  const fixed = {
    oshi: [t.oshi.lead],
    suki: [t.suki.lead],
    sugao: [t.yoso.lead, t.honne.lead].filter(Boolean)
  };
  const groups = {
    oshi: [],
    suki: [],
    sugao: []
  };
  const placed = new Set();
  for (const g of CARD_AI_FACE_IDS) for (const sp of fixed[g]) if (sp && lines.includes(sp) && !placed.has(sp)) {
    groups[g].push(sp);
    placed.add(sp);
  }
  const v = Object.fromEntries(lines.map(sp => [sp, Math.max(...mons.filter(m => m.species === sp).map(m => cardAiMonScore(db, who, m, 99, 'master')))]));
  const rest = lines.filter(sp => !placed.has(sp)).sort((a, b) => v[b] - v[a] || (a < b ? -1 : 1));
  const snake = [...order, ...order.slice().reverse()];
  rest.forEach((sp, i) => {
    groups[snake[i % snake.length]].push(sp);
  });
  for (const g of CARD_AI_FACE_IDS) groups[g].sort((a, b) => v[b] - v[a] || (a < b ? -1 : 1));
  return groups;
};
const cardAiFaceSpec = (db, who, slot, freeIn = null, groupsIn = null) => {
  const t = CARD_AI_FACES[who] || CARD_AI_FACES.mua;
  const row = t[slot] || t.oshi;
  const face = slot === 'yoso' || slot === 'honne' ? 'sugao' : slot;
  const lay = groupsIn ? null : cardAiFaceLayout(db, who);
  const groups = groupsIn || lay.groups;
  const mine = groups[face] || [];
  const lead = row.lead && mine.includes(row.lead) ? row.lead : mine[0] || null;
  const avoid = CARD_AI_FACE_IDS.filter(g => g !== face).flatMap(g => groups[g]);
  const keep = CARD_AI_FACE_IDS.filter(g => g !== face).flatMap(g => g === 'sugao' ? [t.yoso.lead || groups.sugao[0], t.honne.lead || groups.sugao[0]] : [t[g].lead]).filter(Boolean);
  const free = Number.isInteger(freeIn) ? freeIn : lay && lay.free[slot] || 0;
  return {
    face,
    slot,
    lead,
    avoid,
    keep: [...new Set(keep)],
    free,
    style: cardAiStyleOf(row.style) || 'normal'
  };
};
const CARD_AI_FACE_NOISE = Object.freeze({
  sorashido: {
    yoso: {
      master: 0.3
    }
  }
});
const CARD_AI_FACE_LAYOUTS = Object.freeze({
  mua: {
    oshi: ['mocchi', 'metalner', 'golem', 'hare', 'centaur', 'worm', 'mew', 'arrowhead', 'zilla'],
    suki: ['joker', 'henger', 'dino', 'dragon', 'kyubi', 'undine', 'ghost', 'gali', 'colorpandora', 'plant'],
    sugao: ['tiger', 'durahan', 'naga', 'phoenix', 'pixie', 'jell', 'monol', 'suezo'],
    free: {
      oshi: 0,
      suki: 0,
      yoso: 0,
      honne: 1
    }
  },
  kiki: {
    oshi: ['golem', 'durahan', 'gali', 'phoenix', 'mew', 'metalner', 'suezo', 'monol', 'ghost'],
    suki: ['dragon', 'worm', 'henger', 'tiger', 'zilla', 'centaur', 'mocchi', 'pixie', 'joker'],
    sugao: ['hare', 'dino', 'naga', 'kyubi', 'undine', 'jell', 'arrowhead', 'colorpandora', 'plant'],
    free: {
      oshi: 1,
      suki: 0,
      yoso: 0,
      honne: 0
    }
  },
  momosuke: {
    oshi: ['durahan', 'metalner', 'ghost', 'dino', 'mocchi', 'dragon', 'naga', 'monol', 'joker'],
    suki: ['tiger', 'centaur', 'kyubi', 'undine', 'phoenix', 'colorpandora', 'mew', 'worm', 'jell', 'gali'],
    sugao: ['henger', 'hare', 'golem', 'plant', 'suezo', 'pixie', 'arrowhead', 'zilla'],
    free: {
      oshi: 0,
      suki: 0,
      yoso: 1,
      honne: 1
    }
  },
  dra: {
    oshi: ['tiger', 'phoenix', 'hare', 'worm', 'mew', 'jell', 'plant', 'zilla', 'monol'],
    suki: ['dragon', 'durahan', 'dino', 'kyubi', 'undine', 'centaur', 'arrowhead', 'suezo', 'ghost', 'colorpandora'],
    sugao: ['henger', 'golem', 'metalner', 'mocchi', 'pixie', 'gali', 'naga', 'joker'],
    free: {
      oshi: 1,
      suki: 1,
      yoso: 1,
      honne: 1
    }
  },
  atsu: {
    oshi: ['dragon', 'golem', 'henger', 'worm', 'centaur', 'suezo', 'naga', 'colorpandora', 'monol'],
    suki: ['tiger', 'hare', 'dino', 'mew', 'gali', 'mocchi', 'pixie', 'zilla'],
    sugao: ['durahan', 'metalner', 'phoenix', 'kyubi', 'undine', 'jell', 'arrowhead', 'ghost', 'plant', 'joker'],
    free: {
      oshi: 0,
      suki: 0,
      yoso: 0,
      honne: 0
    }
  },
  kyuko: {
    oshi: ['durahan', 'henger', 'hare', 'dino', 'centaur', 'mew', 'mocchi', 'naga', 'monol'],
    suki: ['dragon', 'golem', 'phoenix', 'worm', 'jell', 'suezo', 'pixie', 'plant', 'colorpandora'],
    sugao: ['tiger', 'metalner', 'kyubi', 'undine', 'gali', 'arrowhead', 'ghost', 'zilla', 'joker'],
    free: {
      oshi: 1,
      suki: 1,
      yoso: 1,
      honne: 1
    }
  },
  sorashido: {
    oshi: ['henger', 'mew', 'joker', 'metalner', 'hare', 'phoenix', 'mocchi', 'gali', 'naga'],
    suki: ['tiger', 'durahan', 'dragon', 'plant', 'centaur', 'kyubi', 'undine', 'worm', 'arrowhead', 'monol'],
    sugao: ['jell', 'suezo', 'golem', 'dino', 'ghost', 'zilla', 'pixie', 'colorpandora'],
    free: {
      oshi: 1,
      suki: 0,
      yoso: 0,
      honne: 1
    }
  },
  erubin: {
    oshi: ['durahan', 'dragon', 'golem', 'hare', 'metalner', 'gali', 'naga', 'mocchi', 'plant'],
    suki: ['monol', 'phoenix', 'dino', 'mew', 'centaur', 'suezo', 'pixie', 'zilla', 'joker'],
    sugao: ['tiger', 'henger', 'worm', 'kyubi', 'undine', 'jell', 'arrowhead', 'colorpandora', 'ghost'],
    free: {
      oshi: 1,
      suki: 0,
      yoso: 0,
      honne: 0
    }
  }
});
const CARD_AI_FACE_RANK = Object.freeze(['oshi', 'yoso', 'suki', 'honne']);
const CARD_AI_FACE_PAIRS = Object.freeze([['oshi', 'suki'], ['oshi', 'yoso'], ['suki', 'yoso'], ['oshi', 'honne'], ['suki', 'honne']]);
const cardAiFaceLayoutMemo = {};
const cardAiFaceLayout = (db, who) => {
  const key = `${who}:${Object.keys(db.monsters).length}`;
  if (cardAiFaceLayoutMemo[key]) return cardAiFaceLayoutMemo[key];
  const fixedLay = cardAiFaceFixedLayout(db, who);
  if (fixedLay) {
    cardAiFaceLayoutMemo[key] = fixedLay;
    return fixedLay;
  }
  let last = null;
  for (let oi = 0; oi < CARD_AI_FACE_ORDERS.length; oi++) {
    const groups = cardAiFaceGroupsBy(db, who, CARD_AI_FACE_ORDERS[oi]);
    const free = {
      oshi: 1,
      suki: 1,
      yoso: 1,
      honne: 1
    };
    const deckOf = slot => cardAiFaceBuildWith(db, who, cardAiFaceSpec(db, who, slot, free[slot], groups), 'master', cardAiSeededRand(`face:${who}:${slot}:master`), {}, null);
    let ok = false;
    for (let round = 0; round < 8; round++) {
      const d = Object.fromEntries(CARD_AI_FACE_SLOTS.map(sl => [sl, deckOf(sl)]));
      const bad = CARD_AI_FACE_PAIRS.find(([a, b]) => cardAiFaceShare(d[a], d[b]) > CARD_AI_FACE_SHARE_MAX || cardAiFaceTrioDiff(d[a], d[b]) < CARD_AI_FACE_TRIO_DIFF);
      if (!bad) {
        ok = true;
        break;
      }
      const loser = [...bad].sort((x, y) => CARD_AI_FACE_RANK.indexOf(y) - CARD_AI_FACE_RANK.indexOf(x)).find(sl => free[sl]);
      if (!loser) break;
      free[loser] = 0;
    }
    last = {
      groups,
      free,
      order: oi,
      ok
    };
    if (ok) break;
  }
  cardAiFaceLayoutMemo[key] = last;
  return last;
};
const cardAiFaceFixedLayout = (db, who) => {
  const L = CARD_AI_FACE_LAYOUTS[who];
  const t = CARD_AI_FACES[who];
  if (!L || !t) return null;
  const lines = [...new Set(Object.values(db.monsters).filter(m => m.ready !== false && !m.dexOnly && !m.variant && String(m.wave) !== 'hybrid').map(m => m.species))].sort();
  const all = [...L.oshi, ...L.suki, ...L.sugao];
  if (JSON.stringify(all.slice().sort()) !== JSON.stringify(lines)) return null;
  if (!L.oshi.includes(t.oshi.lead) || !L.suki.includes(t.suki.lead) || [t.yoso.lead, t.honne.lead].some(x => x && !L.sugao.includes(x))) return null;
  const v = Object.fromEntries(lines.map(sp => [sp, Math.max(...Object.values(db.monsters).filter(m => m.species === sp && !m.variant && String(m.wave) !== 'hybrid').map(m => cardAiMonScore(db, who, m, 99, 'master')))]));
  const groups = Object.fromEntries(CARD_AI_FACE_IDS.map(g => [g, L[g].slice().sort((a, b) => v[b] - v[a] || (a < b ? -1 : 1))]));
  const free = {
    ...L.free
  };
  const deckOf = slot => cardAiFaceBuildWith(db, who, cardAiFaceSpec(db, who, slot, free[slot], groups), 'master', cardAiSeededRand(`face:${who}:${slot}:master`), {}, null);
  const d = Object.fromEntries(CARD_AI_FACE_SLOTS.map(sl => [sl, deckOf(sl)]));
  const ok = !CARD_AI_FACE_PAIRS.some(([a, b]) => cardAiFaceShare(d[a], d[b]) > CARD_AI_FACE_SHARE_MAX || cardAiFaceTrioDiff(d[a], d[b]) < CARD_AI_FACE_TRIO_DIFF);
  return ok ? {
    groups,
    free,
    order: 'fixed',
    ok: true
  } : null;
};
const cardAiFaceGroups = (db, who) => cardAiFaceLayout(db, who).groups;
const cardAiFaceFreeMap = (db, who) => cardAiFaceLayout(db, who).free;
const cardAiHistoryEntryOf = (raw, db) => {
  if (!cardAiDeckIsObj(raw) || !CARD_AI_FACE_SLOTS.includes(raw.slot)) return null;
  const name = cardAiDeckText(raw.name, CARD_AI_DECK_NAME_MAX);
  const id = typeof raw.id === 'string' && /^[a-z0-9:_-]{1,40}$/i.test(raw.id) ? raw.id : null;
  const sp = cardAiDeckIsObj(raw.spec) ? raw.spec : null;
  const strs = (a, n) => Array.isArray(a) ? a.filter(x => typeof x === 'string' && x.length <= 40).slice(0, n) : [];
  if (!name || !id || !sp || typeof sp.lead !== 'string') return null;
  const spec = {
    lead: sp.lead,
    avoid: strs(sp.avoid, 60),
    keep: strs(sp.keep, 10),
    free: sp.free === 1 ? 1 : 0,
    style: cardAiStyleOf(sp.style) || 'normal'
  };
  const plan = db && cardAiDeckIsObj(raw.plan) && cardAiPlanClean(db, raw.plan) ? cardAiDeckEntryOf({
    plan: raw.plan
  }, db).plan : null;
  const okNo = no => typeof no === 'string' && (!db || db.cards[no] || db.monsters[no]);
  const from = Number.isFinite(raw.from) && raw.from > 0 ? Math.floor(raw.from) : 0;
  const to = Number.isFinite(raw.to) && raw.to >= from ? Math.floor(raw.to) : from;
  return {
    id,
    slot: raw.slot,
    name,
    plan,
    spec,
    monsters: strs(raw.monsters, 3).filter(okNo),
    top: strs(raw.top, 8).filter(okNo),
    from,
    to
  };
};
const cardNormalizeAiHistory = (raw, db = typeof CARD_BATTLE_DATA !== 'undefined' ? CARD_BATTLE_DATA : null) => {
  const perWho = {};
  const src = cardAiDeckIsObj(raw) && cardAiDeckIsObj(raw.perWho) ? raw.perWho : {};
  for (const who of Object.keys(src)) {
    if (!CARD_AI_FACES[who] || !Array.isArray(src[who])) continue;
    const seen = new Set();
    const list = src[who].map(e => cardAiHistoryEntryOf(e, db)).filter(e => e && !seen.has(e.id) && seen.add(e.id)).sort((a, b) => b.to - a.to).slice(0, CARD_AI_HISTORY_MAX);
    if (list.length) perWho[who] = list;
  }
  return {
    v: 1,
    perWho
  };
};
const CARD_AI_PLAY_WORDS = Object.freeze({
  mua: ['はしゃぎ組', 'ぴかぴか組', 'るんるん隊', 'ときめき作戦', 'わくわく隊', 'きゅんきゅん隊'],
  kiki: ['ぶちかまし', '力くらべ', 'ねばり腰', 'ひと押し', 'ぽかぽか隊', '根性勝負'],
  momosuke: ['センター', 'きらめき舞台', 'アンコール', '大歓声', 'ラストサビ', 'ファンサ'],
  dra: ['ゆるっと隊', 'ひなたぼっこ', 'じっくり作戦', 'まったり組', 'おひるね隊', 'ぽてぽて歩き'],
  atsu: ['全力投球', '再戦上等', '熱血組', '一直線', '真剣一本', '燃える魂'],
  kyuko: ['夜ふかし', '大逆転', '月あかり', 'ひらめき', 'ないしょ話', 'ねこの目'],
  sorashido: ['必勝の表', '勝ち筋', 'データ戦', '方程式', '答え合わせ', '分析班'],
  erubin: ['仲間の輪', '支え合い', 'ほっこり組', 'ぬくもり隊', 'あったか隊', 'ひだまり組']
});
const cardAiFaceMakeName = (db, who, slot, others, used, rnd = Math.random) => {
  const spec = cardAiFaceSpec(db, who, slot);
  const mon = Object.values(db.monsters).find(m => m.species === spec.lead && !m.variant && String(m.wave) !== 'hybrid');
  if (!mon) return null;
  const words = (CARD_AI_PLAY_WORDS[who] || []).slice();
  for (let i = words.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [words[i], words[j]] = [words[j], words[i]];
  }
  for (const w of words) {
    const n = `${mon.name}の${w}`;
    if (n.length <= CARD_AI_DECK_NAME_MAX && !used.includes(n) && cardAiFaceNameOk(db, who, slot, n, others)) return n;
  }
  return null;
};
const cardAiFaceDefaultName = (who, slot) => {
  const t = CARD_AI_FACES[who];
  if (!t) return null;
  if (slot === 'yoso') return CARD_AI_STYLE_NAMES[who] || null;
  return t[slot] && t[slot].name || null;
};
const cardAiFaceRuns = t => typeof t === 'string' ? t.match(/[゠-ヿー]+|[一-鿿々]+|[ぁ-ゟ]+/g) || [] : [];
const cardAiFaceShareWord = (a, b) => {
  const ra = cardAiFaceRuns(a),
    rb = cardAiFaceRuns(b);
  const kind = r => /^[゠-ヿー]+$/.test(r) ? 'kata' : /^[一-鿿々]+$/.test(r) ? 'kan' : 'hira';
  const sub = (x, y, n) => {
    for (let i = 0; i + n <= x.length; i++) if (y.includes(x.slice(i, i + n))) return true;
    return false;
  };
  for (const x of ra) for (const y of rb) {
    const k = kind(x);
    if (k !== kind(y)) continue;
    if (k === 'kata' && (x === y && x.length >= 2 || x.length >= 3 && y.includes(x) || y.length >= 3 && x.includes(y))) return true;
    if (k === 'kan' && x.length >= 2 && y.length >= 2 && sub(x, y, 2)) return true;
    if (k === 'hira' && x.length >= 3 && y.length >= 3 && sub(x, y, 3)) return true;
  }
  return false;
};
const cardAiFaceNameOk = (db, who, slot, name, others = []) => {
  if (typeof name !== 'string' || !name) return false;
  const base = CARD_AI_STYLE_NAMES[who];
  if (/攻め|守り|ふつう/.test(name) || base && name.startsWith(`${base}・`)) return false;
  if (others.some(o => cardAiFaceShareWord(name, o))) return false;
  if (cardAiFaceNicks(who).some(n => name.includes(n))) return false;
  if (slot === 'oshi' || slot === 'suki') {
    const spec = cardAiFaceSpec(db, who, slot);
    const mon = Object.values(db.monsters).find(m => m.species === spec.lead && !m.variant);
    const row = (CARD_AI_FACES[who] || {})[slot] || {};
    const words = [mon && mon.name, ...(Array.isArray(row.words) ? row.words : [])].filter(Boolean);
    if (!words.some(w => name.includes(w))) return false;
  }
  return true;
};
const cardAiFaceNicks = who => {
  const out = new Set();
  const add = rows => {
    (Array.isArray(rows) ? rows : []).forEach(t => {
      if (t && typeof t.nick === 'string' && t.nick.trim().length >= 2) out.add(t.nick.trim());
    });
  };
  try {
    if (typeof ASSISTANT_MASMON_PLAN !== 'undefined' && Array.isArray(ASSISTANT_MASMON_PLAN)) {
      const p = ASSISTANT_MASMON_PLAN.find(x => x && x.id === who);
      if (p) {
        add(p.team);
        add(p.bench);
        add(p.more);
      }
    }
  } catch (_) {}
  try {
    if (typeof assistantLifeMasmonTeamOf === 'function') add(assistantLifeMasmonTeamOf(who));
  } catch (_) {}
  return [...out];
};
const cardAiFaceNameOf = (w, who, slot) => w && w.decks && w.decks[slot] && w.decks[slot].name || cardAiFaceDefaultName(who, slot);
const cardAiFaceOtherNames = (w, who, slot) => CARD_AI_FACE_SLOTS.filter(s => s !== slot && !(slot === 'yoso' && s === 'honne' || slot === 'honne' && s === 'yoso')).map(s => cardAiFaceNameOf(w, who, s)).filter(Boolean);
const cardAiDeckPickFace = (main, rnd) => {
  const r = rnd();
  const m = cardAiFaceOf(main);
  if (!m) return CARD_AI_FACE_IDS[Math.min(CARD_AI_FACE_IDS.length - 1, Math.floor(r * CARD_AI_FACE_IDS.length))];
  if (r < CARD_AI_DECK_MAIN) return m;
  const others = CARD_AI_FACE_IDS.filter(s => s !== m);
  return others[r - CARD_AI_DECK_MAIN < (1 - CARD_AI_DECK_MAIN) / 2 ? 0 : 1];
};
const cardAiFaceBuild = (db, who, slot, level, rnd, extra = {}, plan = null, style = null) => {
  const spec = cardAiFaceSpec(db, who, slot);
  return cardAiFaceBuildWith(db, who, cardAiStyleOf(style) ? {
    ...spec,
    style: cardAiStyleOf(style)
  } : spec, level, rnd, extra, plan);
};
const cardAiFaceBuildWith = (db, who, spec, level, rnd, extra = {}, plan = null) => {
  const lv = CARD_AI_BUILD[level] ? level : 'normal';
  const nz = ((CARD_AI_FACE_NOISE[who] || {})[spec.slot] || {})[lv] || 0;
  const opts = avoid => ({
    ...extra,
    style: spec.style,
    face: {
      lead: spec.lead,
      avoid,
      keep: spec.keep,
      free: spec.free,
      ...(nz ? {
        noise: nz
      } : {})
    },
    ...(plan ? {
      plan
    } : {})
  });
  const deck = cardAiBuildDeck(db, who, lv, rnd, opts(spec.avoid));
  if (deck.monsters.length >= 3) return deck;
  return cardAiBuildDeck(db, who, lv, rnd, opts(spec.keep));
};
const cardAiFacePreviewDeck = (db, who, slot, plan = null, level = 'master', style = null) => cardAiFaceBuild(db, who, slot, level, cardAiSeededRand(`face:${who}:${slot}:${level}`), {}, plan, style);
const cardAiFaceShare = (a, b) => {
  const cnt = cards => cards.reduce((m, no) => {
    m[no] = (m[no] || 0) + 1;
    return m;
  }, {});
  const ca = cnt(a.cards),
    cb = cnt(b.cards);
  const same = Object.keys(ca).reduce((s, no) => s + Math.min(ca[no], cb[no] || 0), 0);
  return same / Math.max(1, Math.max(a.cards.length, b.cards.length));
};
const cardAiFaceTrioDiff = (a, b) => a.monsters.filter(no => !b.monsters.includes(no)).length;
const CARD_AI_FACE_POLICY = Object.freeze({
  oshi: '推しのモンスターが主役。推しが活躍できるカードを優先する',
  suki: '好きなモンスターが主役。そのモンスターらしさが出るカードを優先する',
  yoso: 'よそいきの組み方。ふだんどおりの、無難で強い組み方',
  honne: '本音の組み方。ふだんはやらないけれど、ほんとはやってみたい組み方'
});
const cardAiDeckFacts = (db, who, slot, styleIn = null) => {
  const spec0 = cardAiFaceSpec(db, who, slot);
  const spec = cardAiStyleOf(styleIn) ? {
    ...spec0,
    style: cardAiStyleOf(styleIn)
  } : spec0;
  const trio = cardAiFacePreviewDeck(db, who, slot, null, 'master', spec.style).monsters;
  const cands = cardAiPlanCandidates(db, who, 'master', trio);
  const fields = Object.values(db.cards).filter(c => c.ready && c.kind === 'fld').map(c => c.name);
  const leadMon = trio.map(no => db.monsters[no]).find(m => m && cardAiFaceLineOf(m) === spec.lead);
  return {
    trio,
    cands,
    fields,
    spec,
    range: cardAiPlanHabitRange(who, 'master', spec.style),
    facts: {
      style: spec.style,
      face: spec.face,
      side: slot === 'yoso' || slot === 'honne' ? slot : null,
      lead: leadMon && leadMon.name || null,
      policy: CARD_AI_FACE_POLICY[slot] || null,
      favorites: trio.map(no => (db.monsters[no] || {}).name).filter(Boolean).slice(0, 5),
      cards: cands.map(c => ({
        no: c.no,
        name: c.name,
        kind: c.kind,
        guts: c.guts,
        damage: Number.isFinite(c.damage) ? c.damage : null,
        user: c.user,
        area: !!cardHasEff(c, 'area')
      })),
      fields,
      habit: cardAiPlanHabitRange(who, 'master', spec.style),
      prefer: CARD_AI_PLAN_RANGE.prefer.slice()
    }
  };
};
const cardAiDeckFlagOn = () => {
  try {
    return typeof cardGrowStyleOn === 'function' && cardGrowStyleOn() === true;
  } catch (_) {
    return false;
  }
};
let cardAiRecipeState = null;
let cardAiDeckSetting = {
  on: true
};
const cardAiDeckToday = () => typeof cardTodayJst === 'function' ? cardTodayJst() : new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
const cardAiRecipeRead = async () => {
  const raw = await storeGet(CARD_AI_RECIPE2_KEY, null).catch(() => null);
  const v1 = cardAiDeckIsObj(raw) ? null : await storeGet(CARD_AI_RECIPE_KEY, null).catch(() => null);
  return cardNormalizeAiRecipe2(raw, cardAiDeckToday(), v1);
};
const cardLoadAiRecipe = async () => {
  try {
    cardAiRecipeState = await cardAiRecipeRead();
  } catch (_) {
    cardAiRecipeState = cardNormalizeAiRecipe2(null, cardAiDeckToday());
  }
  try {
    cardAiDeckSetting = cardNormalizeAiDeck(await storeGet(CARD_AI_DECK_KEY, null));
  } catch (_) {
    cardAiDeckSetting = {
      on: true
    };
  }
  await cardAiHistoryRead();
  await cardAiWishRead();
  return cardAiRecipeState;
};
const cardSaveAiRecipe = async next => {
  cardAiRecipeState = next;
  try {
    return await storeSet(CARD_AI_RECIPE2_KEY, next);
  } catch (_) {
    return false;
  }
};
const cardSaveAiDeck = async on => {
  cardAiDeckSetting = {
    on: !!on
  };
  try {
    await storeSet(CARD_AI_DECK_KEY, cardAiDeckSetting);
  } catch (_) {}
  return cardAiDeckSetting;
};
let cardAiHistoryState = {
  v: 1,
  perWho: {}
};
const cardAiHistoryRead = async () => {
  try {
    cardAiHistoryState = cardNormalizeAiHistory(await storeGet(CARD_AI_HISTORY_KEY, null));
  } catch (_) {
    cardAiHistoryState = {
      v: 1,
      perWho: {}
    };
  }
  return cardAiHistoryState;
};
const cardAiHistoryPush = async (who, entry) => {
  const cur = await cardAiHistoryRead();
  const list = [entry, ...(cur.perWho[who] || []).filter(e => e.id !== entry.id)];
  const next = cardNormalizeAiHistory({
    v: 1,
    perWho: {
      ...cur.perWho,
      [who]: list
    }
  });
  cardAiHistoryState = next;
  try {
    await storeSet(CARD_AI_HISTORY_KEY, next);
  } catch (_) {}
  return next;
};
const cardAiDeckAskOn = () => cardAiDeckFlagOn() && cardAiDeckSetting.on !== false && typeof cardTalkOpen === 'function' && cardTalkOpen();
const cardAiDeckFetch = async (who, facts) => {
  if (!cardAiDeckAskOn() || typeof fetch === 'undefined') return null;
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (ac) ac.abort();
  }, CARD_AI_DECK_WAIT_MS);
  try {
    const breederId = typeof ensureBreederId === 'function' ? await ensureBreederId() : null;
    const samples = typeof cardTalkSamples === 'function' ? cardTalkSamples(who, 'challenge') : [];
    const r = await fetch(CARD_TALK_URL, {
      method: 'POST',
      headers: typeof SB_HEADERS !== 'undefined' ? SB_HEADERS : {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        kind: 'deckPlan',
        breederId: breederId || 'unknown',
        assistantId: who,
        samples,
        facts
      }),
      signal: ac ? ac.signal : undefined
    });
    const res = r.ok ? await r.json() : null;
    if (!res || res.ok !== true || res.kind !== 'plan') return null;
    return {
      plan: {
        prefer: Array.isArray(res.prefer) ? res.prefer : [],
        field: Array.isArray(res.field) ? res.field : [],
        habit: cardAiDeckIsObj(res.habit) ? res.habit : {}
      },
      name: cardAiDeckText(res.name, CARD_AI_DECK_NAME_MAX),
      line: cardAiDeckText(res.line, CARD_AI_DECK_LINE_MAX)
    };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const cardAiFaceDiverseOk = (db, who, slot, plan, w, side, style = null) => {
  const mine = cardAiFacePreviewDeck(db, who, slot, plan, 'master', style);
  const others = ['oshi', 'suki', side === 'honne' ? 'honne' : 'yoso'].filter(s => s !== slot && !((slot === 'yoso' || slot === 'honne') && (s === 'yoso' || s === 'honne')));
  return others.every(s => {
    const e = w && w.decks && w.decks[s];
    const d = cardAiFacePreviewDeck(db, who, s, e && e.plan, 'master', e && e.style);
    return cardAiFaceShare(mine, d) <= CARD_AI_FACE_SHARE_MAX && cardAiFaceTrioDiff(mine, d) >= CARD_AI_FACE_TRIO_DIFF;
  });
};
const CARD_AI_WISH_KEY = 'mh_card_ai_deck_wish_v1';
const CARD_AI_WISH_PLAN_OK = Object.freeze({
  mua: {
    oshi: ['attack'],
    suki: ['guard'],
    yoso: ['attack', 'guard', 'normal'],
    honne: ['attack', 'guard', 'normal']
  },
  kiki: {
    oshi: ['attack', 'guard', 'normal'],
    suki: [],
    yoso: ['attack', 'normal'],
    honne: ['attack', 'normal']
  },
  momosuke: {
    oshi: ['guard'],
    suki: ['attack', 'guard', 'normal'],
    yoso: ['attack', 'guard', 'normal'],
    honne: ['attack', 'guard', 'normal']
  },
  dra: {
    oshi: ['attack', 'guard', 'normal'],
    suki: ['attack', 'normal'],
    yoso: ['attack', 'guard', 'normal'],
    honne: ['attack', 'guard', 'normal']
  },
  atsu: {
    oshi: ['guard', 'normal'],
    suki: ['attack', 'guard', 'normal'],
    yoso: ['attack', 'guard'],
    honne: []
  },
  kyuko: {
    oshi: [],
    suki: ['guard', 'normal'],
    yoso: ['attack', 'guard', 'normal'],
    honne: ['attack', 'guard', 'normal']
  },
  sorashido: {
    oshi: ['attack', 'normal'],
    suki: ['attack', 'guard', 'normal'],
    yoso: [],
    honne: []
  },
  erubin: {
    oshi: ['attack', 'guard', 'normal'],
    suki: [],
    yoso: ['guard', 'normal'],
    honne: ['guard', 'normal']
  }
});
const cardAiWishPlanOk = (who, slot, plan) => {
  const row = CARD_AI_WISH_PLAN_OK[who];
  const list = row && Array.isArray(row[slot]) ? row[slot] : [];
  return !!cardAiStyleOf(plan) && list.includes(plan);
};
const CARD_AI_WISH_KEEP = 20;
const cardAiWishOf = who => {
  let w = null;
  try {
    w = typeof assistantLifeDeckWish === 'function' ? assistantLifeDeckWish(who) : null;
  } catch (_) {
    w = null;
  }
  if (!cardAiDeckIsObj(w)) return null;
  const face = w.face === 'like' ? 'suki' : cardAiFaceOf(w.face);
  const day = typeof w.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w.day) ? w.day : null;
  if (!face || !day) return null;
  const nm = cardAiDeckText(w.name, CARD_AI_DECK_NAME_MAX);
  const name = nm && nm.length >= 2 ? nm : null;
  const plan = cardAiStyleOf(w.plan);
  let h = 5381;
  for (const ch of `${plan || ''}|${name || ''}`) h = (h * 33 ^ ch.codePointAt(0)) >>> 0;
  return {
    face,
    name,
    plan,
    day,
    mark: `${face}:${day}:${h.toString(36)}`
  };
};
const cardNormalizeAiWish = raw => {
  const pick = (key, ok) => {
    const out = {};
    const src = cardAiDeckIsObj(raw) && cardAiDeckIsObj(raw[key]) ? raw[key] : {};
    for (const who of Object.keys(src)) {
      if (!CARD_AI_FACES[who] || !Array.isArray(src[who])) continue;
      const list = [...new Set(src[who].filter(ok))].slice(-CARD_AI_WISH_KEEP);
      if (list.length) out[who] = list;
    }
    return out;
  };
  const used = pick('used', x => typeof x === 'string' && /^(oshi|suki|sugao):\d{4}-\d{2}-\d{2}(:[0-9a-z]{1,8})?$/.test(x));
  const fought = pick('fought', x => typeof x === 'string' && x.length > 0 && x.length <= CARD_AI_DECK_NAME_MAX);
  return {
    v: 1,
    used,
    ...(Object.keys(fought).length ? {
      fought
    } : {})
  };
};
let cardAiWishState = {
  v: 1,
  used: {}
};
const cardAiWishRead = async () => {
  try {
    cardAiWishState = cardNormalizeAiWish(await storeGet(CARD_AI_WISH_KEY, null));
  } catch (_) {
    cardAiWishState = {
      v: 1,
      used: {}
    };
  }
  return cardAiWishState;
};
const cardAiWishPending = async who => {
  if (!cardAiDeckFlagOn()) return null;
  const wish = cardAiWishOf(who);
  if (!wish) return null;
  const st = await cardAiWishRead();
  return (st.used[who] || []).includes(wish.mark) ? null : wish;
};
const cardAiWishMarkUsed = async (who, wish) => {
  const st = await cardAiWishRead();
  const next = cardNormalizeAiWish({
    ...st,
    used: {
      ...st.used,
      [who]: [...(st.used[who] || []), wish.mark]
    }
  });
  cardAiWishState = next;
  try {
    await storeSet(CARD_AI_WISH_KEY, next);
  } catch (_) {}
  return next;
};
const cardAiDeckWishFought = async (who, name) => {
  if (!cardAiDeckFlagOn() || !CARD_AI_FACES[who] || typeof name !== 'string' || !name) return null;
  const st = await cardAiWishRead();
  if (((st.fought || {})[who] || []).includes(name)) return st;
  const next = cardNormalizeAiWish({
    ...st,
    fought: {
      ...(st.fought || {}),
      [who]: [...((st.fought || {})[who] || []), name]
    }
  });
  cardAiWishState = next;
  try {
    await storeSet(CARD_AI_WISH_KEY, next);
  } catch (_) {}
  return next;
};
const cardAiDeckWishFirst = (who, name) => !!name && !((cardAiWishState && cardAiWishState.fought || {})[who] || []).includes(name);
const cardAiWishName = (db, who, slot, name, others, used) => {
  if (!name) return null;
  const spec = cardAiFaceSpec(db, who, slot);
  const mon = Object.values(db.monsters).find(m => m.species === spec.lead && !m.variant && String(m.wave) !== 'hybrid');
  const full = mon && !name.includes(mon.name) ? `${mon.name}の${name}` : name;
  if (full.length > CARD_AI_DECK_NAME_MAX || used.includes(full)) return null;
  return cardAiFaceNameOk(db, who, slot, full, others) ? full : null;
};
const cardAiDeckBusy = new Set();
const cardAiDeckRebuild = async (who, reason, opts = {}) => {
  if (!cardAiDeckFlagOn() || !CARD_AI_DECKS[who] || !CARD_AI_FACES[who] || cardAiDeckBusy.has(who) || typeof CARD_BATTLE_DATA === 'undefined') return null;
  cardAiDeckBusy.add(who);
  try {
    const db = CARD_BATTLE_DATA;
    const now = Number.isFinite(opts.now) ? opts.now : Date.now();
    const side = cardAiFaceSugaoSide(cardAiFaceMaterial(who));
    const before = await cardAiRecipeRead();
    const wish = await cardAiWishPending(who);
    const slot = wish ? cardAiFaceSlotOf(wish.face, side) : cardAiDeckOldest(before.perWho[who] || null, side);
    const prev0 = before.perWho[who] && before.perWho[who].decks[slot] || null;
    const wishStyle = wish && wish.plan && cardAiWishPlanOk(who, slot, wish.plan) ? wish.plan : null;
    const style = wish ? wishStyle : prev0 && prev0.style || null;
    const f = cardAiDeckFacts(db, who, slot, style);
    const got = await cardAiDeckFetch(who, f.facts);
    const cur = await cardAiRecipeRead();
    const w = cur.perWho[who] || {
      met: true,
      gamesSince: 0,
      slotsDone: 0,
      decks: {}
    };
    const prev = w.decks[slot] || null;
    const jitter = () => cardAiDeckJitter(prev && prev.plan, {
      cands: f.cands,
      fields: f.fields,
      range: f.range,
      rnd: cardAiSeededRand(`jitter:${who}:${slot}:${now}`)
    });
    let plan = got && cardAiPlanClean(db, got.plan) ? got.plan : jitter();
    if (!cardAiFaceDiverseOk(db, who, slot, plan, w, side, style)) {
      const j = jitter();
      plan = cardAiFaceDiverseOk(db, who, slot, j, w, side, style) ? j : prev && prev.plan || null;
    }
    const others = cardAiFaceOtherNames(w, who, slot);
    let name = null,
      since = now,
      past = null;
    const histNow = await cardAiHistoryRead();
    const usedNames = [...CARD_AI_FACE_SLOTS.map(sl => cardAiFaceNameOf(w, who, sl)), ...(histNow.perWho[who] || []).map(e => e.name)].filter(Boolean);
    const wishName = wish ? cardAiWishName(db, who, slot, wish.name, others, usedNames) : null;
    if (!prev && wishName) name = wishName;
    if (prev) {
      const a0 = cardAiFacePreviewDeck(db, who, slot, prev.plan, 'master', prev.style),
        a1 = cardAiFacePreviewDeck(db, who, slot, plan, 'master', style);
      const changed = cardAiFaceTrioDiff(a0, a1) >= 1 || cardAiFaceShare(a0, a1) <= CARD_AI_RENAME_SHARE;
      name = prev.name;
      since = prev.since || prev.at || now;
      if (changed || wishName) {
        const used = usedNames;
        const fresh = wishName || (got && got.name && !used.includes(got.name) && cardAiFaceNameOk(db, who, slot, got.name, others) ? got.name : cardAiFaceMakeName(db, who, slot, others, used, cardAiSeededRand(`name:${who}:${slot}:${now}`)));
        if (fresh) {
          const spec = cardAiFaceSpec(db, who, slot);
          past = {
            id: `${slot}-${since}`,
            slot,
            name: cardAiFaceNameOf(w, who, slot),
            plan: prev.plan,
            spec: {
              lead: spec.lead,
              avoid: spec.avoid,
              keep: spec.keep,
              free: spec.free,
              style: cardAiStyleOf(prev.style) || spec.style
            },
            monsters: a0.monsters.slice(0, 3),
            top: [...new Set(a0.cards)].slice(0, 8),
            from: since,
            to: now
          };
          name = fresh;
          since = now;
        }
      }
    }
    const isWish = !!wishName && name === wishName;
    const entry = cardAiDeckEntryOf({
      plan,
      name,
      line: got ? got.line : prev && prev.line,
      at: now,
      since,
      ai: !!got,
      style,
      wish: isWish || !!(prev && prev.wish) && name === (prev && prev.name)
    }, db);
    if (past) await cardAiHistoryPush(who, past);
    const passed = Number.isFinite(opts.passed) ? opts.passed : w.slotsDone;
    const nextW = {
      ...w,
      met: true,
      decks: {
        ...w.decks,
        [slot]: entry
      },
      gamesSince: reason === 'games' ? 0 : w.gamesSince,
      slotsDone: reason === 'slot' ? Math.max(w.slotsDone, passed) : w.slotsDone
    };
    await cardSaveAiRecipe({
      ...cur,
      perWho: {
        ...cur.perWho,
        [who]: nextW
      }
    });
    if (wish) await cardAiWishMarkUsed(who, wish);
    return {
      who,
      slot,
      ai: !!got,
      ...(wish ? {
        wish: wish.mark,
        wishName: !!wishName,
        wishStyle: !!wishStyle
      } : {})
    };
  } catch (_) {
    return null;
  } finally {
    cardAiDeckBusy.delete(who);
  }
};
const cardAiDeckRunDue = async (opts = {}) => {
  if (!cardAiDeckFlagOn()) return [];
  await cardLoadAiRecipe();
  const now = Number.isFinite(opts.now) ? opts.now : Date.now();
  let seedKey = '';
  try {
    seedKey = typeof ensureBreederId === 'function' ? String(await ensureBreederId()) : '';
  } catch (_) {
    seedKey = '';
  }
  const passed = cardAiDeckSlotsPassed(cardAiDeckSlotTimes(cardAiRecipeState.day, seedKey), now);
  const done = [];
  for (const who of Object.keys(cardAiRecipeState.perWho)) {
    const w = cardAiRecipeState.perWho[who];
    const why = cardAiDeckDue(w, passed) || (w.met && !Object.keys(w.decks).length ? 'first' : null);
    if (!why) continue;
    const r = await cardAiDeckRebuild(who, why === 'first' ? 'slot' : why, {
      now,
      passed
    });
    if (r) done.push(r);
  }
  return done;
};
const cardAiDeckMarkMet = async who => {
  if (!cardAiDeckFlagOn() || !CARD_AI_DECKS[who]) return false;
  const cur = await cardAiRecipeRead();
  const w = cur.perWho[who];
  if (w && w.met && Object.keys(w.decks).length) {
    cardAiRecipeState = cur;
    return true;
  }
  await cardSaveAiRecipe({
    ...cur,
    perWho: {
      ...cur.perWho,
      [who]: {
        gamesSince: 0,
        slotsDone: 0,
        decks: {},
        ...(w || {}),
        met: true
      }
    }
  });
  void cardAiDeckRebuild(who, 'slot');
  return true;
};
const cardAiDeckAfterMatch = async who => {
  if (!cardAiDeckFlagOn() || !CARD_AI_DECKS[who]) return null;
  const cur = await cardAiRecipeRead();
  const w = cur.perWho[who] || {
    met: true,
    gamesSince: 0,
    slotsDone: 0,
    decks: {}
  };
  const nextW = {
    ...w,
    met: true,
    gamesSince: w.gamesSince + 1
  };
  await cardSaveAiRecipe({
    ...cur,
    perWho: {
      ...cur.perWho,
      [who]: nextW
    }
  });
  if (nextW.gamesSince >= CARD_AI_DECK_GAMES) void cardAiDeckRebuild(who, 'games');
  return nextW.gamesSince;
};
const CARD_AI_PICK_NOW = 0.8;
const cardAiHistoryOf = who => cardAiHistoryState && cardAiHistoryState.perWho[who] || [];
const cardAiDeckIdFace = id => {
  if (cardAiFaceOf(id)) return id;
  if (typeof id === 'string' && id.startsWith('h:')) {
    const sl = id.slice(2).split('-')[0];
    return sl === 'yoso' || sl === 'honne' ? 'sugao' : cardAiFaceOf(sl);
  }
  return null;
};
const cardAiDeckPickId = (main, hist, rnd) => {
  if (!Array.isArray(hist) || !hist.length) return cardAiDeckPickFace(main, rnd);
  const r = rnd();
  if (r < CARD_AI_PICK_NOW) {
    const m = cardAiFaceOf(main);
    if (!m) return CARD_AI_FACE_IDS[Math.min(2, Math.floor(r / CARD_AI_PICK_NOW * 3))];
    if (r < 0.5) return m;
    const others = CARD_AI_FACE_IDS.filter(f => f !== m);
    return others[r < 0.5 + (CARD_AI_PICK_NOW - 0.5) / 2 ? 0 : 1];
  }
  const w = hist.map((_, i) => CARD_AI_HISTORY_MAX - i);
  let x = (r - CARD_AI_PICK_NOW) / (1 - CARD_AI_PICK_NOW) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < hist.length; i++) {
    x -= w[i];
    if (x < 0) return `h:${hist[i].id}`;
  }
  return `h:${hist[hist.length - 1].id}`;
};
const cardAiDeckNextMemo = {};
const cardAiDeckChosenMemo = {};
const cardAiDeckNextId = who => {
  if (!cardAiDeckFlagOn() || !CARD_AI_DECKS[who] || !CARD_AI_FACES[who]) return null;
  const hist = cardAiHistoryOf(who);
  const cur = cardAiDeckNextMemo[who];
  const valid = cardAiFaceOf(cur) || typeof cur === 'string' && cur.startsWith('h:') && hist.some(e => `h:${e.id}` === cur);
  if (!valid) {
    cardAiDeckNextMemo[who] = cardAiDeckPickId(cardAiFaceMain(cardAiFaceMaterial(who)), hist, Math.random);
    delete cardAiDeckChosenMemo[who];
  }
  return cardAiDeckNextMemo[who];
};
const cardAiDeckNextStyle = who => cardAiDeckIdFace(cardAiDeckNextId(who));
const cardAiDeckChoose = (who, id) => {
  if (!cardAiDeckFlagOn() || !CARD_AI_FACES[who]) return null;
  if (id == null) {
    delete cardAiDeckNextMemo[who];
    delete cardAiDeckChosenMemo[who];
    return cardAiDeckNextId(who);
  }
  if (!cardAiDeckChoices(who).some(c => c.id === id)) return cardAiDeckNextId(who);
  cardAiDeckNextMemo[who] = id;
  cardAiDeckChosenMemo[who] = true;
  return id;
};
const cardAiDeckChosen = who => cardAiDeckChosenMemo[who] ? cardAiDeckNextMemo[who] || null : null;
const cardAiDeckChoices = who => {
  if (!cardAiDeckFlagOn() || !CARD_AI_FACES[who]) return [];
  const now = CARD_AI_FACE_IDS.map(f => ({
    id: f,
    face: f,
    name: cardAiFaceName(who, f),
    past: false,
    from: 0,
    to: 0
  }));
  const past = cardAiHistoryOf(who).map(e => ({
    id: `h:${e.id}`,
    face: cardAiDeckIdFace(`h:${e.id}`),
    name: e.name,
    past: true,
    from: e.from,
    to: e.to
  }));
  return [...now, ...past];
};
const cardAiDeckPeriodText = (from, to) => {
  const d = t => {
    const x = new Date(t);
    return Number.isNaN(x.getTime()) || !(t > 0) ? '' : `${x.getMonth() + 1}/${x.getDate()}`;
  };
  const a = d(from),
    b = d(to);
  return a && b && a !== b ? `${a}〜${b}` : a || b;
};
const cardAiDeckMainFace = who => cardAiDeckFlagOn() && CARD_AI_FACES[who] ? cardAiFaceMain(cardAiFaceMaterial(who)) : null;
const cardAiFaceName = (who, face) => {
  const slot = cardAiFaceSlotOf(face, cardAiFaceSugaoSide(cardAiFaceMaterial(who)));
  if (!slot) return null;
  return cardAiFaceNameOf(cardAiRecipeState && cardAiRecipeState.perWho[who], who, slot);
};
const cardAiDeckNextName = who => {
  const id = cardAiDeckNextId(who);
  if (!id) return null;
  if (cardAiFaceOf(id)) return cardAiFaceName(who, id);
  const e = cardAiHistoryOf(who).find(x => `h:${x.id}` === id);
  return e ? e.name : null;
};
const cardAiDeckNextDone = who => {
  if (!cardAiDeckChosenMemo[who]) delete cardAiDeckNextMemo[who];
};
const cardAssistantDeckPick = (who, rand = Math.random, level = 'normal', extra = {}, idIn = null) => {
  if (!cardAiDeckFlagOn() || !CARD_AI_DECKS[who] || !CARD_AI_FACES[who] || typeof CARD_BATTLE_DATA === 'undefined') return null;
  const rnd = typeof rand === 'function' ? rand : Math.random;
  const mat = cardAiFaceMaterial(who);
  const hist = cardAiHistoryOf(who);
  let id = typeof idIn === 'string' && (cardAiFaceOf(idIn) || hist.some(e => `h:${e.id}` === idIn)) ? idIn : cardAiDeckPickId(cardAiFaceMain(mat), hist, rnd);
  const past = id.startsWith('h:') ? hist.find(e => `h:${e.id}` === id) : null;
  if (past) {
    const deck = cardAiFaceBuildWith(CARD_BATTLE_DATA, who, {
      ...past.spec,
      slot: past.slot
    }, level, rnd, extra, past.plan);
    return {
      styleId: cardAiDeckIdFace(id),
      slot: past.slot,
      deckId: id,
      deckFrom: 'past',
      name: past.name,
      line: null,
      plan: past.plan,
      deck
    };
  }
  if (!cardAiFaceOf(id)) id = 'oshi';
  const slot = cardAiFaceSlotOf(id, cardAiFaceSugaoSide(mat));
  const w = cardAiRecipeState && cardAiRecipeState.perWho[who];
  const e = w && w.decks[slot] || null;
  const plan = e && e.plan ? e.plan : null;
  const deck = cardAiFaceBuild(CARD_BATTLE_DATA, who, slot, level, rnd, extra, plan, e && e.style);
  const nm = cardAiFaceNameOf(w, who, slot);
  const wishFirst = !!(e && e.wish) && cardAiDeckWishFirst(who, nm);
  return {
    styleId: id,
    slot,
    deckId: id,
    deckFrom: 'now',
    name: nm,
    line: e && e.line || null,
    plan,
    deck,
    ...(wishFirst ? {
      wishFirst: true
    } : {})
  };
};
const cardAiRecipeOf = (who, face) => {
  if (!cardAiDeckFlagOn() || !cardAiRecipeState) return null;
  const slot = cardAiFaceSlotOf(face, cardAiFaceSugaoSide(cardAiFaceMaterial(who)));
  const e = slot && cardAiRecipeState.perWho[who] && cardAiRecipeState.perWho[who].decks[slot];
  return e ? {
    plan: e.plan,
    name: e.name,
    line: e.line,
    at: e.at
  } : null;
};
const cardAssistantFacePreview = (who, face, level = 'normal') => {
  if (!cardAiDeckFlagOn() || !CARD_AI_FACES[who] || typeof CARD_BATTLE_DATA === 'undefined') return null;
  if (typeof face === 'string' && face.startsWith('h:')) {
    const e = cardAiHistoryOf(who).find(x => `h:${x.id}` === face);
    if (!e) return null;
    const lv = CARD_AI_BUILD[level] ? level : 'normal';
    const d = cardAiFaceBuildWith(CARD_BATTLE_DATA, who, {
      ...e.spec,
      slot: e.slot
    }, lv, cardAiSeededRand(`face:${who}:${face}:${lv}`), {}, e.plan);
    return {
      monsters: d.monsters.slice(),
      cards: d.cards.slice(),
      styleId: cardAiDeckIdFace(face),
      slot: e.slot,
      side: null,
      name: e.name,
      line: null,
      at: 0,
      past: true,
      from: e.from,
      to: e.to
    };
  }
  const f = cardAiFaceOf(face) || 'oshi';
  const side = cardAiFaceSugaoSide(cardAiFaceMaterial(who));
  const slot = cardAiFaceSlotOf(f, side);
  const e = cardAiRecipeState && cardAiRecipeState.perWho[who] && cardAiRecipeState.perWho[who].decks[slot];
  const deck = cardAiFacePreviewDeck(CARD_BATTLE_DATA, who, slot, e && e.plan, CARD_AI_BUILD[level] ? level : 'normal', e && e.style);
  return {
    monsters: deck.monsters.slice(),
    cards: deck.cards.slice(),
    styleId: f,
    slot,
    side: f === 'sugao' ? side : null,
    name: cardAiFaceNameOf(cardAiRecipeState && cardAiRecipeState.perWho[who], who, slot),
    line: e && e.line || null,
    at: e && e.at || 0
  };
};
const CARD_AI_DECK_VS_LINES = Object.freeze({
  mua: '今日は『{name}』でいくよ♪ まぢ全力だからね！',
  kiki: '今日は『{name}』でお相手しまつ( ˘ω˘)',
  momosuke: '今日のももは『{name}』だよ♡ 勝てるかな〜？w',
  kyuko: 'ほい、今日は『{name}』でいくよぉ笑',
  dra: 'おでは今日『{name}』でいくぞ。えへへ、手加減しないからな',
  atsu: '今日は『{name}』でいくわ笑 全力な！',
  sorashido: '今日は『{name}』でいきます！ 計算済みです笑',
  erubin: '今日は『{name}』でいこうかな🤔 よろしくね笑'
});
const CARD_AI_DECK_WISH_LINES = Object.freeze({
  mua: '考えてくれた『{name}』でいくよ♪ まぢ嬉しい！全力だからね！',
  kiki: '考えてくれた『{name}』でお相手しまつ( ˘ω˘)',
  momosuke: '考えてくれた『{name}』、ももが使いこなしちゃうよ♡ 勝てるかな〜？w',
  kyuko: 'ほい、考えてくれた『{name}』でいくよぉ笑 ありがとね',
  dra: 'おで、考えてくれた『{name}』でいくぞ。えへへ、うれしいな。手加減しないからな',
  atsu: '考えてくれた『{name}』でいくわ笑 全力な！',
  sorashido: '考えてくれた『{name}』でいきます！ これも計算済みです笑',
  erubin: '考えてくれた『{name}』でいこうかな🤔 ありがとね笑'
});
const cardAiDeckVsLine = (who, pick) => {
  if (!pick) return null;
  if (pick.wishFirst && CARD_AI_DECK_WISH_LINES[who] && pick.name) return {
    t: CARD_AI_DECK_WISH_LINES[who].replace('{name}', pick.name),
    e: 'happy'
  };
  if (pick.line) return {
    t: pick.line,
    e: 'happy'
  };
  const tpl = CARD_AI_DECK_VS_LINES[who];
  return tpl && pick.name ? {
    t: tpl.replace('{name}', pick.name),
    e: 'happy'
  } : null;
};
const CARD_DECK_NAME_TAILS = Object.freeze({
  mua: ['まっしぐら隊', '全力ダッシュ団', 'ガンガン突撃隊', '先手必勝隊'],
  momosuke: ['いじわる劇場', 'ちくちく作戦', 'こまらせ隊', 'ずるっこ団'],
  kiki: ['ため撃ち砲台', 'どっかん計画', '大技まつり', 'じっくり砲'],
  kyuko: ['先読みの陣', 'お見通し作戦', '読み筋デッキ', 'ガッツ勘定隊'],
  dra: ['カウンター要塞', 'はね返し城', '鉄壁ガード団', 'ねばり腰の砦'],
  atsu: ['まとめてドーン組', '一掃カーニバル', '全体ぶっぱ隊', '総なめ軍団'],
  sorashido: ['攻略まとめ組', '最適解デッキ', '計算どおり団', 'なんくるない隊'],
  erubin: ['砂の剣士団', 'じっくり見守り隊', '組み直しの陣', 'デュラハン騎士団']
});
const CARD_DECK_NAME_MAX = 18;
const CARD_DECK_STYLE = Object.freeze({
  area: 4,
  guard: 19,
  heal: 4,
  powOverInt: 12,
  intMaxRatio: 2.5
});
const CARD_VS_LINES = Object.freeze({
  mua: {
    easy: {
      e: 'happy',
      t: 'きょうはゆるっと遊ぼ♪ でも攻めるのはやめないよ！'
    },
    normal: {
      e: 'wink',
      t: '先に攻めたもん勝ちぢゃん！ いっくよー！'
    },
    hard: {
      e: 'excited',
      t: 'まぢでガンガンいくから、ついてきてね！'
    },
    expert: {
      e: 'excited',
      t: '全部の弾から選んだモンスターたちだよ！ 本気ダッシュぢゃん！'
    },
    master: {
      e: 'wink',
      t: 'いちばん強い組み合わせで来たよ。止めてみなよ？'
    }
  },
  momosuke: {
    easy: {
      e: 'happy',
      t: 'ももと遊んでくれるの？ 《やさしく》して《あげよっかな〜w》'
    },
    normal: {
      e: 'wink',
      t: 'いじわるの準備、できてるよ？♡'
    },
    hard: {
      e: 'happy',
      t: 'ちくちくいくからね。泣いても知らないよ〜w'
    },
    expert: {
      e: 'wink',
      t: 'とっておきの意地悪、ぜんぶ持ってきたよ♡'
    },
    master: {
      e: 'excited',
      t: '本気のもも、見せてあげる。逃げちゃだめだよ？'
    }
  },
  kiki: {
    easy: {
      e: 'happy',
      t: 'のんびりいきまつね。大技はちょっとだけ♪'
    },
    normal: {
      e: 'happy',
      t: 'じっくりためて、大きいのを当てまつ！'
    },
    hard: {
      e: 'excited',
      t: 'ガッツ、たっぷりためてきまちた。どっかんいきまつよ(˘ω˘)9'
    },
    expert: {
      e: 'excited',
      t: '全部の弾から大技を集めまちた。覚悟してくだちゃい！'
    },
    master: {
      e: 'wink',
      t: 'いちばん強いききで、《お相手》しまつね。'
    }
  },
  kyuko: {
    easy: {
      e: 'happy',
      t: '気楽にいこうねぇ。数えるのは、ほどほどに笑'
    },
    normal: {
      e: 'happy',
      t: 'ガッツと手札の数え合い、始めよっかw'
    },
    hard: {
      e: 'wink',
      t: '三手先まで、もう見えてるよ笑'
    },
    expert: {
      e: 'excited',
      t: '全部の弾から読み筋を組んできたよw'
    },
    master: {
      e: 'wink',
      t: 'きみのデッキも見て《組み直したよ。》読み合い、しよっか'
    }
  },
  dra: {
    easy: {
      e: 'happy',
      t: '気楽にいこうな。おでは守ってるだけだよ'
    },
    normal: {
      e: 'happy',
      t: 'まずは守りを固めるとこからだな'
    },
    hard: {
      e: 'excited',
      t: '打ってこい。全部《はね返して》やるよ'
    },
    expert: {
      e: 'excited',
      t: '全部の弾から1番かたい守りを持ってきた'
    },
    master: {
      e: 'wink',
      t: '本気の要塞だ。崩せるもんなら崩してみな'
    }
  },
  atsu: {
    easy: {
      e: 'happy',
      t: 'ゆるくいこうぜ笑 《全体攻撃》はちょっとだけな'
    },
    normal: {
      e: 'excited',
      t: 'まとめて吹っ飛ばすぞ！ 《楽しもうぜ笑》'
    },
    hard: {
      e: 'excited',
      t: '全員まとめていくからな。《覚悟しとけよ笑》'
    },
    expert: {
      e: 'excited',
      t: '全部の弾から全体攻撃を集めてきた！'
    },
    master: {
      e: 'wink',
      t: '本気のあつだ。一気に終わらせるぞ！'
    }
  },
  sorashido: {
    easy: {
      e: 'happy',
      t: 'ゆるっといきましょう！ でも読みは手を抜かないですよ笑'
    },
    normal: {
      e: 'wink',
      t: '浜の風みたいに、さらっと勝たせてもらいます笑'
    },
    hard: {
      e: 'excited',
      t: 'ここからは本気の読み合いですね・・・！'
    },
    expert: {
      e: 'excited',
      t: '攻略班の作戦、ぜんぶ試させてもらいます笑'
    },
    master: {
      e: 'angry',
      t: 'うぉぉぉ！ 自分の全力、受けてみてください・・・！'
    }
  },
  erubin: {
    easy: {
      e: 'happy',
      t: 'のんびりいこうか。楽しむのが1番だよね☺️'
    },
    normal: {
      e: 'wink',
      t: 'おけ！ 今日の組み方、ちょっと自信あるんだよね笑'
    },
    hard: {
      e: 'normal',
      t: 'ここからはしっかりいくね。それでもよいかな？'
    },
    expert: {
      e: 'excited',
      t: '全部の弾から選んできたよ。いい勝負にしようね'
    },
    master: {
      e: 'wink',
      t: '本気の組み方で来たよ。さすがに負けたくないかな笑'
    }
  }
});
const CARD_VS_TUTORIAL_LINE = Object.freeze({
  e: 'happy',
  t: '練習だよ！ ゆっくりいこ♪'
});
const CARD_RAID_BOSS_FACE = Object.freeze({
  size: '200% auto',
  pos: '50% 24%'
});
const CardRaidBossFace = ({
  className = ''
}) => {
  const src = typeof RAID_XMAS_BOSS_IMG !== 'undefined' ? RAID_XMAS_BOSS_IMG : '';
  if (!src) return React.createElement('span', {
    'data-card-raid-boss-face': '',
    className: `flex items-center justify-center text-[26px] ${className}`
  }, '🎅');
  return React.createElement('span', {
    'data-card-raid-boss-face': src,
    role: 'img',
    'aria-label': '黒いサンタ',
    className: `block bg-no-repeat ${className}`,
    style: {
      backgroundImage: `url(${src})`,
      backgroundSize: CARD_RAID_BOSS_FACE.size,
      backgroundPosition: CARD_RAID_BOSS_FACE.pos
    }
  });
};
const CARD_VS_MS = Object.freeze({
  assistant: 2600,
  pvp: 2600,
  tutorial: 1300
});
const cardLineageOf = m => m && (m.main || m.species) || null;
const cardLineageName = (db, species) => {
  const list = Object.values(db && db.monsters || {});
  const m = list.find(x => x && x.species === species && !x.main && !x.variant) || list.find(x => x && x.species === species);
  return m ? m.name : '';
};
const cardDeckFacts = (db, deck) => {
  const mons = (deck && deck.monsters || []).map(no => cardMonsterOf(db, no)).filter(Boolean);
  const lineCount = {};
  mons.forEach(m => {
    const l = cardLineageOf(m);
    if (l) lineCount[l] = (lineCount[l] || 0) + 1;
  });
  const topLine = Object.entries(lineCount).sort((a, b) => b[1] - a[1])[0] || null;
  const cards = (deck && deck.cards || []).map(no => cardOf(db, no)).filter(Boolean);
  const has = (c, t) => Array.isArray(c.effects) && c.effects.some(e => e && e.t === t);
  return {
    mons,
    sameLine: topLine && topLine[1] >= 2 ? {
      species: topLine[0],
      n: topLine[1]
    } : null,
    area: cards.filter(c => has(c, 'area')).length,
    guard: cards.filter(c => c.kind === 'blk' || c.kind === 'dge').length,
    heal: cards.filter(c => has(c, 'heal') || has(c, 'revive')).length,
    pow: cards.filter(c => c.kind === 'pow').length,
    int: cards.filter(c => c.kind === 'int').length
  };
};
const cardDeckNameMiddle = (db, facts, {
  favorite = null,
  preferFavorite = false
} = {}) => {
  if (facts.sameLine && facts.sameLine.n >= 3) return `${cardLineageName(db, facts.sameLine.species)}一家`;
  if (facts.sameLine) return `${cardLineageName(db, facts.sameLine.species)}コンビ`;
  const favName = favorite && facts.mons.some(m => cardLineageOf(m) === favorite) ? cardLineageName(db, favorite) : '';
  if (preferFavorite && favName) return favName;
  if (facts.area >= CARD_DECK_STYLE.area) return 'まとめて';
  if (facts.guard >= CARD_DECK_STYLE.guard) return 'カチコチ';
  if (facts.heal >= CARD_DECK_STYLE.heal) return 'しぶとい';
  if (facts.pow > 0 && facts.pow >= facts.int * CARD_DECK_STYLE.powOverInt) return 'パワー';
  if (facts.int > 0 && facts.pow <= facts.int * CARD_DECK_STYLE.intMaxRatio) return 'かしこ';
  if (favName) return favName;
  return facts.mons[0] ? cardLineageName(db, cardLineageOf(facts.mons[0])) : '';
};
const cardDeckWordsOverlap = (x, y) => {
  const a = String(x || ''),
    b = String(y || '');
  for (let i = 0; i + 2 <= a.length; i++) if (b.includes(a.slice(i, i + 2))) return true;
  return false;
};
const cardDeckNamePick = (db, facts, who, {
  favorite = null,
  preferFavorite = false,
  last = null,
  rnd = Math.random
} = {}) => {
  const tails = CARD_DECK_NAME_TAILS[who] || CARD_DECK_NAME_TAILS.kyuko;
  const choose = middle => {
    const ok = tails.filter(t => !cardDeckWordsOverlap(middle, t));
    const pool = ok.length > 1 ? ok.filter(t => t !== last) : ok;
    return pool.length ? pool[Math.floor(rnd() * pool.length) % pool.length] : null;
  };
  let middle = cardDeckNameMiddle(db, facts, {
    favorite,
    preferFavorite
  });
  let tail = choose(middle);
  if (!tail) {
    const fav = favorite && facts.mons.some(m => cardLineageOf(m) === favorite) ? cardLineageName(db, favorite) : '';
    middle = fav || (facts.mons[0] ? cardLineageName(db, cardLineageOf(facts.mons[0])) : '');
    tail = choose(middle) || tails[0];
  }
  return {
    middle,
    tail
  };
};
const cardDeckNameLastTail = {};
const cardAssistantDeckName = (db, deck, who, level, rnd = Math.random) => {
  const a = typeof ASSISTANTS !== 'undefined' ? ASSISTANTS.find(x => x.id === who) : null;
  const owner = a ? a.name : 'あいて';
  const favorite = typeof CARD_AI_FAVORITE !== 'undefined' ? CARD_AI_FAVORITE[who] : null;
  const {
    middle,
    tail
  } = cardDeckNamePick(db, cardDeckFacts(db, deck), who, {
    favorite,
    preferFavorite: rnd() < 0.5,
    last: cardDeckNameLastTail[who],
    rnd
  });
  cardDeckNameLastTail[who] = tail;
  const plain = `${owner}の${middle}${tail}`;
  if (level !== 'master') return plain;
  const strong = `${owner}の本気の${middle}${tail}`;
  return strong.length <= CARD_DECK_NAME_MAX ? strong : plain;
};
const CARD_VS_CSS = `
/* 背の低い縦の画面(390×600 など)では、相手の立ち絵とモンスターの絵を小さくして高さに収める(はみ出して頭が切れ、「あなた」と「タップで始める」が重なっていた。2026-11-01 見た目の点検) */
@media (orientation: portrait) and (max-height: 700px) { [data-card-vs] { --mh-vs-foe-h: 18vh; --mh-vs-mon-h: 15vh; } }
/* 背の低い横の画面(568×320 など)では、相手の立ち絵とモンスターの絵・ひとことの字を少し小さくして高さに収める(ひとことが4〜5行・今日のデッキの名前が2段になると、
   相手の欄が画面より高くなり、名前の字が上で切れていた。2026-11-11 助手の立ち絵の見直し) */
@media (orientation: landscape) and (max-height: 360px) { [data-card-vs] { --mh-vs-foe-h: 26vh; --mh-vs-mon-h: 16vh; } [data-card-vs] [data-card-vs-line] { font-size: 11px; line-height: 1.25; padding-top: 3px; padding-bottom: 3px; } }
@keyframes mhVsFoeIn { from { transform: translateX(60%); opacity: 0 } to { transform: none; opacity: 1 } }
@keyframes mhVsMonFoe { 0% { transform: translateX(140%) scale(.6); opacity: 0 } 70% { transform: translateX(-6%) scale(1.06); opacity: 1 } 100% { transform: none; opacity: 1 } }
@keyframes mhVsMonMe { 0% { transform: translateX(-140%) scale(.6); opacity: 0 } 70% { transform: translateX(6%) scale(1.06); opacity: 1 } 100% { transform: none; opacity: 1 } }
@keyframes mhVsPop { 0% { transform: scale(2.4); opacity: 0 } 60% { transform: scale(.9); opacity: 1 } 100% { transform: scale(1); opacity: 1 } }
@keyframes mhVsFade { from { opacity: 0 } to { opacity: 1 } }
.mh-vs-foe { animation: mhVsFoeIn .38s cubic-bezier(.2,.9,.3,1.2) both }
.mh-vs-mon-foe { animation: mhVsMonFoe .34s ease-out both }
.mh-vs-mon-me { animation: mhVsMonMe .34s ease-out both }
.mh-vs-pop { animation: mhVsPop .36s ease-out both }
.mh-vs-fade { animation: mhVsFade .3s ease-out both }
@media (prefers-reduced-motion: reduce) { .mh-vs-foe, .mh-vs-mon-foe, .mh-vs-mon-me, .mh-vs-pop, .mh-vs-fade { animation-duration: .01s } }
`;
const cardVsBoxOf = src => {
  if (typeof ART_CONTENT_BOXES === 'undefined' || !src) return null;
  const file = String(src).split('?')[0];
  const served = typeof assistantArtFile === 'function' ? assistantArtFile(file) : file;
  return ART_CONTENT_BOXES[served.replace(/^images\//, '')] || ART_CONTENT_BOXES[file.replace(/^images\//, '')] || null;
};
const CardVsArt = ({
  src,
  alt,
  aspect,
  spread = 1,
  className = '',
  style = {},
  kira = null,
  onImgError = null,
  ...rest
}) => {
  const box = cardVsBoxOf(src);
  if (!box) {
    const img = React.createElement("img", _extends({
      src: src,
      alt: alt,
      draggable: false,
      onError: onImgError || undefined,
      className: `w-full object-contain object-bottom ${className}`,
      style: {
        aspectRatio: `${aspect}`,
        ...(kira ? null : style)
      }
    }, kira ? null : rest));
    return kira ? React.createElement("div", _extends({
      className: "relative w-full",
      style: {
        isolation: 'isolate',
        ...style
      }
    }, rest), React.createElement("span", {
      "data-card-kira": kira,
      className: `${cardKiraRimClass(kira)} block`
    }, img)) : img;
  }
  const [x0, y0, x1, y1, a] = box;
  const fw = Math.max(0.01, x1 - x0),
    fh = Math.max(0.01, y1 - y0);
  const ca = fw * a / fh;
  const wP = ca >= aspect * spread ? 100 * spread / fw : 100 * a / (fh * aspect);
  const hP = wP * aspect / a;
  const pos = {
    width: `${wP}%`,
    height: `${hP}%`,
    left: `${50 - (x0 + fw / 2) * wP}%`,
    top: `${100 - y1 * hP}%`
  };
  return React.createElement("div", _extends({
    className: "relative w-full",
    style: {
      aspectRatio: `${aspect}`,
      ...(kira ? {
        isolation: 'isolate'
      } : null),
      ...style
    }
  }, rest), kira && React.createElement(CardKiraAura, {
    kind: kira,
    src: src,
    layer: "back",
    style: pos
  }), kira ? React.createElement("span", {
    "data-card-kira": kira,
    className: `${cardKiraRimClass(kira)} absolute`,
    style: pos
  }, React.createElement("img", {
    src: src,
    alt: alt,
    draggable: false,
    onError: onImgError || undefined,
    className: `absolute inset-0 h-full w-full max-w-none ${className}`
  })) : React.createElement("img", {
    src: src,
    alt: alt,
    draggable: false,
    onError: onImgError || undefined,
    className: `absolute max-w-none ${className}`,
    style: pos
  }), kira && React.createElement(CardKiraAura, {
    kind: kira,
    src: src,
    layer: "front",
    style: pos
  }));
};
const CardVsMonsters = ({
  db,
  monsters,
  side,
  start,
  step
}) => React.createElement("div", {
  className: "flex w-full items-end justify-center gap-1.5"
}, (monsters || []).slice(0, 3).map((no, i) => {
  const m = cardMonsterOf(db, no);
  if (!m) return null;
  const art = typeof cardMonArtOk === 'function' ? cardMonArtOk(m) : cardMonArt(m);
  return React.createElement("div", {
    key: `${no}-${i}`,
    "data-card-vs-mon": no,
    className: `${side === 'foe' ? 'mh-vs-mon-foe' : 'mh-vs-mon-me'} flex min-w-0 flex-1 flex-col items-center`,
    style: {
      animationDelay: `${start + i * step}ms`,
      maxWidth: 140
    }
  }, art ? (() => {
    const kira = typeof cardKiraOf === 'function' ? cardKiraOf(db, no) : null;
    const el = React.createElement(CardVsArt, {
      src: art,
      alt: m.name,
      aspect: 1,
      spread: 1.1,
      kira: kira,
      onImgError: typeof cardArtOnError === 'function' ? cardArtOnError(art, CARD_IMG(m.img)) : null,
      className: "drop-shadow-[0_4px_6px_rgba(0,0,0,.7)]",
      style: {
        width: 'min(100%, var(--mh-vs-mon-h, 19vh), 140px)'
      }
    });
    return el;
  })() : React.createElement("img", {
    src: CARD_IMG(m.img),
    alt: m.name,
    draggable: false,
    className: "w-full rounded-md object-cover",
    style: {
      aspectRatio: '63 / 88',
      maxHeight: 'min(var(--mh-vs-mon-h, 19vh), 140px)'
    }
  }), React.createElement("span", {
    "data-card-vs-mon-name": true,
    className: "mt-0.5 block w-full text-center",
    style: {
      containerType: 'inline-size'
    }
  }, React.createElement("span", {
    className: "whitespace-nowrap font-black text-white",
    style: {
      fontSize: `min(10px, calc(100cqw / ${String(m.name).length + 0.5}))`,
      textShadow: '0 1px 2px #000'
    }
  }, m.name)));
}));
const CardVsDeckName = ({
  text,
  tone
}) => text ? React.createElement("div", {
  "data-card-vs-deck-name": true,
  className: `mh-vs-fade max-w-full rounded-2xl px-3 py-0.5 text-center font-black leading-tight ${String(text).length > 16 ? 'text-[11px]' : 'text-[13px]'} ${tone === 'foe' ? 'bg-rose-950/80 text-rose-100' : 'bg-sky-950/80 text-sky-100'}`,
  style: {
    ...JA_LABEL_STYLE,
    animationDelay: tone === 'foe' ? '450ms' : '1250ms'
  }
}, jaWrap(text)) : null;
const CardVsIntro = ({
  db,
  intro,
  onDone,
  meIcon = null
}) => {
  const done = useRef(false);
  const finish = () => {
    if (done.current) return;
    done.current = true;
    onDone && onDone();
  };
  const ms = CARD_VS_MS[intro.mode] || CARD_VS_MS.assistant;
  const foe = intro.foe || {};
  const me = intro.me || {};
  const nos = [...(foe.monsters || []), ...(me.monsters || [])];
  const [ready, setReady] = useState(() => typeof cardArtReady !== 'function' || cardArtReady(db, nos));
  useEffect(() => {
    if (ready) return undefined;
    let alive = true;
    void cardArtPreload(db, nos).then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!ready) return undefined;
    const t = setTimeout(finish, ms);
    return () => clearTimeout(t);
  }, [ready]);
  if (!ready) {
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-card-vs-loading": true,
      className: "relative flex h-full min-h-0 flex-1 flex-col items-center justify-center text-white",
      style: {
        background: 'linear-gradient(170deg, #4c0519 0%, #1e1b4b 48%, #0c4a6e 100%)'
      }
    }, React.createElement("b", {
      className: "animate-pulse text-[15px] font-black"
    }, "対戦の準備中…"));
  }
  const who = foe.who && typeof ASSISTANTS !== 'undefined' ? ASSISTANTS.find(x => x.id === foe.who) : null;
  const short = intro.mode === 'tutorial';
  const step = short ? 90 : 170;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-card-vs": intro.mode,
    role: "button",
    tabIndex: 0,
    "aria-label": "対戦開始(タップで始める)",
    onClick: () => {
      Audio_.fgSe.tap();
      finish();
    },
    className: "relative flex h-full min-h-0 flex-1 cursor-pointer select-none flex-col overflow-hidden text-white",
    style: {
      background: 'linear-gradient(170deg, #4c0519 0%, #1e1b4b 48%, #0c4a6e 100%)'
    }
  }, React.createElement("style", null, CARD_VS_CSS), React.createElement("div", {
    "aria-hidden": "true",
    className: "pointer-events-none absolute inset-0 opacity-30",
    style: {
      background: 'repeating-linear-gradient(115deg, rgba(255,255,255,.18) 0 2px, transparent 2px 22px)'
    }
  }), React.createElement("div", {
    className: "relative z-[1] flex min-h-0 flex-1 flex-col justify-center landscape:flex-row-reverse"
  }, React.createElement("div", {
    "data-card-vs-side": "foe",
    className: "flex min-h-0 flex-col items-center justify-end gap-1.5 px-3 pb-2 pt-3 landscape:flex-1 landscape:justify-center"
  }, React.createElement("div", {
    className: "flex w-full max-w-[420px] items-end gap-2"
  }, React.createElement("div", {
    className: "mh-vs-foe shrink-0",
    style: {
      width: 'min(34vw, var(--mh-vs-foe-h, 30vh), 150px)'
    }
  }, who ? typeof CardAssistantArt === 'function' ? React.createElement("div", {
    "data-card-vs-foe-art": true,
    className: "w-full"
  }, React.createElement(CardAssistantArt, {
    src: assistantFullImage(who, foe.line && foe.line.e || 'happy'),
    alt: who.name,
    className: "w-full",
    style: {
      aspectRatio: '3 / 4'
    }
  })) : React.createElement(CardVsArt, {
    "data-card-vs-foe-art": true,
    src: assistantFullImage(who, foe.line && foe.line.e || 'happy'),
    alt: who.name,
    aspect: 3 / 4
  }) : foe.raidBoss ? React.createElement("span", {
    "data-card-vs-foe-icon": true,
    "data-card-vs-raid-boss": true,
    className: "block aspect-square w-full overflow-hidden rounded-full border-[3px] border-red-500 bg-slate-950 shadow-[0_0_18px_rgba(239,68,68,.45)]"
  }, React.createElement(CardRaidBossFace, {
    className: "h-full w-full"
  })) : React.createElement("span", {
    "data-card-vs-foe-icon": true,
    className: "block aspect-square w-full"
  }, React.createElement(CardPvpAvatar, {
    icon: foe.icon,
    frame: foe.frame,
    className: "h-full w-full"
  }))), React.createElement("div", {
    className: "mh-vs-fade min-w-0 flex-1 pb-1",
    style: {
      animationDelay: '250ms'
    }
  }, React.createElement("b", {
    className: "block text-[16px] font-black leading-tight",
    style: JA_LABEL_STYLE
  }, foe.name || 'あいて'), foe.line && foe.line.t && React.createElement("p", {
    "data-card-vs-line": true,
    className: "mt-1 rounded-2xl rounded-bl-sm bg-white px-2.5 py-1.5 text-[12px] font-bold leading-snug text-slate-900",
    style: JA_WRAP_STYLE
  }, cardRuleLine(foe.line.t)))), foe.styleName && typeof CardFoeDeckChip === 'function' ? React.createElement("div", {
    "data-card-vs-style": true,
    className: "mh-vs-fade flex max-w-full flex-col items-center gap-1"
  }, React.createElement(CardFoeTeamName, {
    text: foe.deckName
  }), React.createElement(CardFoeDeckChip, {
    name: foe.styleName,
    styleId: foe.styleId,
    kind: "vs"
  })) : React.createElement(CardVsDeckName, {
    text: foe.deckName,
    tone: "foe"
  }), React.createElement(CardVsMonsters, {
    db: db,
    monsters: foe.monsters,
    side: "foe",
    start: short ? 200 : 500,
    step: step
  })), React.createElement("div", {
    "aria-hidden": "true",
    "data-card-vs-mark": true,
    className: "mh-vs-pop flex shrink-0 items-center justify-center py-1 text-[44px] font-black italic leading-none text-amber-300 landscape:px-2",
    style: {
      animationDelay: short ? '400ms' : '1000ms',
      WebkitTextStroke: '2px #7c2d12',
      textShadow: '0 4px 0 rgba(0,0,0,.45)'
    }
  }, "VS"), React.createElement("div", {
    "data-card-vs-side": "me",
    className: "flex min-h-0 flex-col items-center justify-start gap-1.5 px-3 pb-3 pt-2 landscape:flex-1 landscape:justify-center"
  }, React.createElement(CardVsMonsters, {
    db: db,
    monsters: me.monsters,
    side: "me",
    start: short ? 500 : 1100,
    step: step
  }), React.createElement(CardVsDeckName, {
    text: me.deckName,
    tone: "me"
  }), React.createElement("div", {
    className: "mh-vs-fade flex max-w-full items-center gap-2",
    style: {
      animationDelay: short ? '600ms' : '1200ms'
    }
  }, meIcon && React.createElement("span", {
    "data-card-vs-me-icon": true,
    "aria-hidden": "true",
    className: "block h-8 w-8 shrink-0"
  }, meIcon), React.createElement("b", {
    className: "min-w-0 text-[14px] font-black",
    style: JA_LABEL_STYLE
  }, me.name || 'あなた')))), React.createElement("p", {
    className: "relative z-[1] shrink-0 pb-2 text-center text-[10px] font-bold text-white/60"
  }, "タップで始める"));
};
