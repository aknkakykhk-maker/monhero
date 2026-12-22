// ===== MFバトルカード: 戦術カード(ガンビット型)の中身(純粋な計算) =====
// 2026-10-29 社長: 戦術カードは FF12 のガンビットの形。1行 = 「条件カード ▶ 行動カード」。上の行から順に見て、
//   条件に当たった行の行動をする(当たらなければ次の行)。どれにも当たらなければ基本カードの型で打つ。
//   カードは4つの山(246枚): 条件132(どの枠でも使う)・基本20(大まかな型。中身は docs/progress/card-deck-share/base-cards-20.md)・ブリーダー38・モンスター56。
//   N146・R86・SR14・はじめに配る10枚。段ごとに1枚(ライフ90%〜10%・ガッツ1〜7 など)
//   枠: 基本(メイン1+サブ2)・ブリーダーの枠・モンスター1体ごとの枠(同じカードをどの子の枠にも入れられる)
//   案と表: docs/progress/card-deck-share/(ブランチ card-tactics-mock)
// ★この部品は pure(画面・保存を触らない)。82 の cardAiChooseAction が policy.gambit(枠)を持つときだけ cardTacticDecide を呼ぶ。
//   policy.gambit が無ければ何もしない(助手と対戦・マルチの助手の強さは変わらない)。
//   何も入れていないとき(0行・基本カードなし)の強さは社長の別案待ち(2026-10-29)。いまは今の打ち方のまま
//
// 行動の「いつ見るか」: attack(自分の攻撃を選ぶとき)/ guard(攻撃を受けたとき)/ guts(ガッツの番)
//   いまの場面に合わない行と、行動で出せる手が無い行は飛ばす。損しかない攻撃(点数0以下)も「出せる手が無い」として飛ばす
// 条件の「標的」: 当たった子を、そのまま行動の相手にする。foes … 相手の子の番号の組 / mine … 自分の子の番号の組(守るとき、狙われた子がこの中にいるか)

// ---- カードの表 ----
// sec … 表の区分 / g … 種類(段をまとめた物。画面の表の1行) / v … 段 / r … レア / start … はじめに配る
const CARD_TACTIC_LIFE = [90, 80, 70, 60, 50, 40, 30, 20, 10];
const cardTacticFine = (fine) => (v) => (fine.includes(v) ? 'R' : 'N'); // 粗い段はN・間の細かい段はR
const CARD_TACTIC_GROUPS = Object.freeze([
  // ---------- 条件 ----------
  { id: 'any', cat: 'cond', sec: '標的', name: 'いつでも', tiers: [['', 'N']], start: [''], desc: 'いつも当たる' },
  { id: 'ko', cat: 'cond', sec: '標的', name: '倒せる相手', tiers: [['', 'N']], start: [''], desc: '出せる技で倒せる相手を標的にする' },
  { id: 'lowest', cat: 'cond', sec: '標的', name: '1番ライフの低い相手', tiers: [['', 'N']], desc: '残りライフが1番少ないモンスター' },
  { id: 'highest', cat: 'cond', sec: '標的', name: '1番ライフの高い相手', tiers: [['', 'N']], desc: '残りライフが1番多いモンスター' },
  { id: 'strongest', cat: 'cond', sec: '標的', name: '1番攻撃の強い相手', tiers: [['', 'R']], desc: 'そのモンスターが使える技の最大ダメージで見積もる(手札は見ない)' },
  { id: 'attacker', cat: 'cond', sec: '標的', name: '前の番に攻撃してきた相手', tiers: [['', 'R']], desc: '直前の相手の番に攻撃してきたモンスター' },
  { id: 'leader', cat: 'cond', sec: '標的', name: '相手のリーダー', tiers: [['', 'R']], desc: '相手が1体目に置いたモンスター' },
  { id: 'type', cat: 'cond', sec: '標的', name: '◯の相手', tiers: [['地上', 'N'], ['空中', 'N'], ['水中', 'N']], desc: 'その特徴のモンスター' },
  { id: 'blood', cat: 'cond', sec: '標的', name: '◯の相手', tiers: [['純血', 'N'], ['混血', 'N']], desc: 'その血のモンスター' },
  { id: 'species', cat: 'cond', sec: '標的', name: '種族を決めた相手', tiers: [['', 'R']], desc: '組むときに種族を1つ選ぶ(1枚で全種族)' },
  { id: 'foeLife', cat: 'cond', sec: 'ライフ', name: '相手のライフ◯%以下', tiers: CARD_TACTIC_LIFE.map((v) => [v, cardTacticFine([80, 60, 40, 20])(v)]), start: [50], desc: 'その割合以下の相手のモンスターを標的にする' },
  { id: 'myLife', cat: 'cond', sec: 'ライフ', name: '自分のライフ◯%以下', tiers: CARD_TACTIC_LIFE.map((v) => [v, cardTacticFine([80, 60, 40, 20])(v)]), desc: 'その割合以下の自分のモンスターがいる(守る相手にする)' },
  { id: 'myGuts', cat: 'cond', sec: 'ガッツ', name: '自分のガッツ◯以上', tiers: [1, 2, 3, 4, 5, 6, 7].map((v) => [v, cardTacticFine([2, 4, 6])(v)]), start: [3], desc: '自分のガッツがその数以上' },
  { id: 'foeGutsLe', cat: 'cond', sec: 'ガッツ', name: '相手のガッツ◯以下', tiers: [0, 1, 2, 3, 4].map((v) => [v, cardTacticFine([1, 3])(v)]), desc: '相手のガッツがその数以下' },
  { id: 'foeGutsGe', cat: 'cond', sec: 'ガッツ', name: '相手のガッツ◯以上', tiers: [3, 4, 5, 6, 7].map((v) => [v, cardTacticFine([4, 6])(v)]), desc: '相手のガッツがその数以上(大技に備える)' },
  { id: 'myHand', cat: 'cond', sec: '手札・山札', name: '自分の手札◯枚以上', tiers: [2, 3, 4, 5].map((v) => [v, cardTacticFine([2, 4])(v)]), desc: '自分の手札がその数以上' },
  { id: 'foeHandGe', cat: 'cond', sec: '手札・山札', name: '相手の手札◯枚以上', tiers: [2, 3, 4, 5].map((v) => [v, cardTacticFine([2, 4])(v)]), desc: '相手の手札がその数以上' },
  { id: 'foeHandLe', cat: 'cond', sec: '手札・山札', name: '相手の手札◯枚以下', tiers: [0, 1, 2].map((v) => [v, cardTacticFine([1])(v)]), desc: '相手の手札がその数以下' },
  { id: 'myDeck', cat: 'cond', sec: '手札・山札', name: '自分の山札◯枚以下', tiers: [30, 20, 10, 5].map((v) => [v, cardTacticFine([20, 5])(v)]), desc: '自分の山札がその数以下' },
  { id: 'foeDeck', cat: 'cond', sec: '手札・山札', name: '相手の山札◯枚以下', tiers: [30, 20, 10, 5].map((v) => [v, cardTacticFine([20, 5])(v)]), desc: '相手の山札がその数以下' },
  { id: 'guardN', cat: 'cond', sec: '手札の中身', name: '手札に守りカード◯枚以上', tiers: [1, 2, 3].map((v) => [v, cardTacticFine([3])(v)]), desc: '回避・防御のカードがその数以上' },
  { id: 'guardKind', cat: 'cond', sec: '手札の中身', name: '手札に◯がある', tiers: [['回避', 'N'], ['防御', 'N']], desc: 'その種類の守りカードがある' },
  { id: 'bigInHand', cat: 'cond', sec: '手札の中身', name: '手札に大技がある', tiers: [['', 'N']], desc: 'ガッツ4以上の攻撃のカードがある' },
  { id: 'areaInHand', cat: 'cond', sec: '手札の中身', name: '手札に全体攻撃がある', tiers: [['', 'R']], desc: '全員に当たる技がある' },
  { id: 'breederInHand', cat: 'cond', sec: '手札の中身', name: '手札にブリーダーのカードがある', tiers: [['', 'N']], desc: 'ブリーダーのカードがある' },
  { id: 'turnLe', cat: 'cond', sec: '番', name: '◯番目まで', tiers: [1, 2, 3, 5].map((v) => [v, cardTacticFine([2])(v)]), desc: '自分の番がその回数まで' },
  { id: 'turnGe', cat: 'cond', sec: '番', name: '◯番目から', tiers: [5, 8, 10, 15].map((v) => [v, cardTacticFine([10])(v)]), desc: '自分の番がその回数から' },
  { id: 'myAlive', cat: 'cond', sec: '場', name: '自分の場が◯体', tiers: [[1, 'R'], [2, 'N'], [3, 'N']], desc: '自分の場に残っている数' },
  { id: 'foeAlive', cat: 'cond', sec: '場', name: '相手の場が◯体', tiers: [[1, 'R'], [2, 'N'], [3, 'N']], desc: '相手の場に残っている数' },
  { id: 'koDiff', cat: 'cond', sec: '場', name: '倒した数で◯ている', tiers: [['勝っ', 'N'], ['負け', 'N']], desc: '倒した数と倒された数をくらべる' },
  { id: 'foeStun', cat: 'cond', sec: '状態', name: '攻撃できない相手', tiers: [['', 'R']], desc: '封じられて次の番に攻撃できない相手のモンスター' },
  { id: 'myStun', cat: 'cond', sec: '状態', name: '攻撃できない味方', tiers: [['', 'N']], desc: '封じられている自分のモンスターがいる' },
  { id: 'foeCharge', cat: 'cond', sec: '状態', name: '溜めている相手', tiers: [['', 'R']], desc: '次の技が何倍にもなる相手のモンスター' },
  { id: 'foeAir', cat: 'cond', sec: '状態', name: '空中に上がった相手', tiers: [['', 'N']], desc: 'いま空中になっている子(もとは地上・水中)' },
  { id: 'field', cat: 'cond', sec: '状態', name: '場に◯全体カードがある', tiers: [['自分の', 'N'], ['相手の', 'N']], desc: 'だれが出した全体カードが場にあるか' },
  { id: 'foeBig', cat: 'cond', sec: '状態', name: '相手が大技を構えている', tiers: [['', 'SR']], desc: '相手のガッツと使える技から、大技を撃てそうと見積もる' },
  { id: 'myHandLe', cat: 'cond', sec: 'ブリーダー向き', name: '自分の手札◯枚以下', tiers: [0, 1, 2].map((v) => [v, 'N']), desc: '自分の手札がその数以下' },
  { id: 'breederN', cat: 'cond', sec: 'ブリーダー向き', name: '手札にブリーダーのカード2枚以上', tiers: [['', 'R']], desc: 'ブリーダーのカードが2枚以上ある' },
  { id: 'breederUnused', cat: 'cond', sec: 'ブリーダー向き', name: 'この番まだブリーダーのカードを使っていない', tiers: [['', 'N']], desc: 'この番に、まだブリーダーのカードを出していない' },
  { id: 'myGutsLe', cat: 'cond', sec: 'ブリーダー向き', name: '自分のガッツ◯以下', tiers: [0, 1, 2, 3].map((v) => [v, 'N']), desc: '自分のガッツがその数以下' },
  { id: 'myDiscard', cat: 'cond', sec: 'ブリーダー向き', name: '捨て札◯枚以上', tiers: [[10, 'N'], [20, 'R']], desc: '自分の捨て札がその数以上' },
  { id: 'myKo', cat: 'cond', sec: 'ブリーダー向き', name: '倒れた味方がいる', tiers: [['', 'N']], desc: '自分のモンスターが1体でも倒れている' },
  { id: 'noField', cat: 'cond', sec: 'ブリーダー向き', name: '場に全体カードが無い', tiers: [['', 'N']], desc: 'どちらの全体カードも場に無い' },
  { id: 'selfLife', cat: 'cond', sec: 'このモンスター', name: 'このモンスターのライフ◯%以下', tiers: CARD_TACTIC_LIFE.map((v) => [v, cardTacticFine([80, 60, 40, 20])(v)]), desc: 'その枠のモンスターのライフがその割合以下(モンスターの枠だけ)' },
  { id: 'selfFresh', cat: 'cond', sec: 'このモンスター', name: 'このモンスターがまだ攻撃していない', tiers: [['', 'N']], desc: 'この番に、その枠のモンスターがまだ攻撃していない' },
  { id: 'selfType', cat: 'cond', sec: 'このモンスター', name: 'このモンスターが◯', tiers: [['地上', 'N'], ['空中', 'N'], ['水中', 'N']], desc: 'その枠のモンスターのいまの特徴' },
  { id: 'selfStun', cat: 'cond', sec: 'このモンスター', name: 'このモンスターが攻撃できない', tiers: [['', 'N']], desc: 'その枠のモンスターが封じられている' },
  { id: 'selfAdv', cat: 'cond', sec: 'このモンスター', name: 'このモンスターが有利な相手がいる', tiers: [['', 'R']], desc: 'その枠のモンスターの手札の技が倍になる相手がいる(その相手を標的にする)' },
  { id: 'incoming', cat: 'cond', sec: '守るとき', name: '受けるダメージ◯以上', tiers: [[3, 'N'], [5, 'N'], [7, 'N'], [10, 'R']], desc: '受ける攻撃の見込みがその数以上(守るときだけ)' },
  { id: 'incomingKo', cat: 'cond', sec: '守るとき', name: '受けると倒れる', tiers: [['', 'N']], desc: '守らないと倒れる攻撃(守るときだけ)' },
  { id: 'incomingArea', cat: 'cond', sec: '守るとき', name: '全体攻撃を受けた', tiers: [['', 'R']], desc: '全員に当たる攻撃を受けている(守るときだけ)' },
  // ---------- 基本カード(大まかな型。基本の枠: メイン1・サブ2) ----------
  { id: 'tBalance', cat: 'base', sec: '基本', name: 'バランス型', tiers: [['', 'N']], start: [''], habit: 'kyuko', desc: 'くせの少ない打ち方(きゅこの型)' },
  { id: 'tAttack', cat: 'base', sec: '基本', name: '攻め型', tiers: [['', 'N']], habit: 'mua', knob: { guardDieOnly: true }, desc: 'ためずに攻める(みゅあの型)' },
  { id: 'tGuard', cat: 'base', sec: '基本', name: '守り型', tiers: [['', 'N']], habit: 'dra', knob: { guardAll: true }, desc: '守りカードを残して堅く守る(ドラの型)' },
  { id: 'tSave', cat: 'base', sec: '基本', name: '溜め型', tiers: [['', 'N']], habit: 'kiki', desc: 'ガッツをためて大技(ききの型)' },
  { id: 'tDisrupt', cat: 'base', sec: '基本', name: '崩し型', tiers: [['', 'N']], habit: 'momosuke', desc: '相手の手を崩す(ももすけの型)' },
  { id: 'tBig', cat: 'base', sec: '基本', name: '大技型', tiers: [['', 'R']], mul: { big: 1.6 }, desc: 'ダメージの大きい技を選ぶ' },
  { id: 'tArea', cat: 'base', sec: '基本', name: '全体型', tiers: [['', 'R']], mul: { area: 1.6 }, knob: { areaMin2: true }, desc: '全体攻撃・全体カードを選ぶ' },
  { id: 'tFinish', cat: 'base', sec: '基本', name: '仕留め型', tiers: [['', 'R']], mul: { finish: 1.6 }, desc: 'あと少しで倒せるモンスターを先に狙う' },
  { id: 'tRush', cat: 'base', sec: '基本', name: '速攻型', tiers: [['', 'R']], mul: { attack: 1.6, big: 0.7 }, knob: { light: true }, desc: '軽い技で手数を出す' },
  { id: 'tSteady', cat: 'base', sec: '基本', name: '堅実型', tiers: [['', 'R']], mul: { keepGuard: 1.3, saveGuts: 1.3, attack: 0.8 }, knob: { safe: true }, desc: '守りとガッツを残して、無理をしない' },
  { id: 'tJam', cat: 'base', sec: '基本', name: 'かく乱守り型', tiers: [['', 'R']], mul: { disrupt: 1.3, keepGuard: 1.3 }, desc: '崩しながら守る' },
  { id: 'tCalm', cat: 'base', sec: '基本', name: '慎重型', tiers: [['', 'R']], calm: true, desc: '極端な打ち方をせず、損得で冷静に打つ(ほかの型の効きを半分に)' },
  { id: 'tFlex', cat: 'base', sec: '基本', name: '臨機応変型', tiers: [['', 'SR']], habit: 'atsu', desc: '場を見て、とどめ・全体・守り・攻めを切り替える(あつの型)' },
  { id: 'tMill', cat: 'base', sec: '基本', name: '持久型', tiers: [['', 'SR']], habit: 'sorashido', desc: '長引かせて、相手の山札切れで勝つ(ソラシドの型)' },
  { id: 'tReckless', cat: 'base', sec: '基本', name: '捨て身型', tiers: [['', 'SR']], mul: { keepGuard: 0.5, finish: 1.3 }, knob: { noGuardUnlessFinish: true }, desc: '守らずに受けて、そのぶん倒しに行く' },
  { id: 'tHand', cat: 'base', sec: '基本', name: '手札温存型', tiers: [['', 'R']], knob: { keepHand: 2 }, desc: '手札を2枚以上残して、次の番に備える' },
  { id: 'tDeck', cat: 'base', sec: '基本', name: '山札節約型', tiers: [['', 'R']], knob: { noDraw: true }, desc: '引くカード・山札を減らすカードを控え、山札を切らさない' },
  { id: 'tFocus', cat: 'base', sec: '基本', name: '一点集中型', tiers: [['', 'R']], knob: { focus: true }, desc: '同じ相手を倒れるまで狙い続ける' },
  { id: 'tSpread', cat: 'base', sec: '基本', name: '分散型', tiers: [['', 'SR']], mul: { area: 1.4 }, knob: { spread: true }, desc: '全員を少しずつ削り、最後にまとめて倒す' },
  { id: 'tComeback', cat: 'base', sec: '基本', name: '逆転型', tiers: [['', 'SR']], knob: { comeback: true }, desc: '勝っているあいだは堅く、負けたら捨て身で攻める' },
  // ---------- 行動(ブリーダーカード・モンスターカード) ----------
  { id: 'atk', cat: 'monster', sec: '攻撃', phase: 'attack', name: '攻める', tiers: [['', 'N']], start: [''], desc: '点数が1番高い攻撃' },
  { id: 'kind', cat: 'monster', sec: '攻撃', phase: 'attack', name: '◯の技を出す', tiers: [['ちから', 'N'], ['かしこさ', 'N'], ['特殊', 'N']], desc: 'その種類の技を出す' },
  { id: 'cost', cat: 'monster', sec: '攻撃', phase: 'attack', name: '◯を出す', tiers: [['軽い技(ガッツ0〜1)', 'N'], ['中くらいの技(2〜3)', 'N'], ['大技(4以上)', 'N']], start: ['大技(4以上)'], desc: '払うガッツで選ぶ' },
  { id: 'reach', cat: 'monster', sec: '攻撃', phase: 'attack', name: '◯を出す', tiers: [['全体攻撃', 'R'], ['単体攻撃', 'N']], desc: '全員に当たる技か、1体に当てる技か' },
  { id: 'eff', cat: 'monster', sec: '攻撃', phase: 'attack', name: '「◯」の技を出す', tiers: [['回避されない', 'N'], ['攻撃できなくする', 'R'], ['ガッツを減らす', 'N'], ['吸い取る', 'N'], ['2回攻撃', 'R'], ['防御で減らない', 'N'], ['回避されても半分', 'N'], ['種族に強い', 'N'], ['ダメージを割り振る', 'R'], ['2枚同時', 'N'], ['手札に戻る', 'N'], ['カード投げ', 'SR']], desc: 'その効き目のついた技を出す' },
  { id: 'attach', cat: 'monster', sec: '攻撃', phase: 'attack', name: '付けるカードを使う', tiers: [['', 'R']], desc: '技に付けるカードをいっしょに出す' },
  { id: 'attachKind', cat: 'monster', sec: '攻撃', phase: 'attack', name: '付けるカード: ◯', tiers: [['ダメージを上げる', 'N'], ['回避させない', 'R'], ['ガッツを軽くする', 'N']], desc: 'その効き目の付けるカードを、技にいっしょに出す' },
  { id: 'spe', cat: 'monster', sec: '特殊技', phase: 'attack', name: '特殊技: ◯', tiers: [['味方を回復', 'N'], ['引く', 'N'], ['空中になる', 'N'], ['安全になる', 'R'], ['まゆと羽化', 'R'], ['のりうつる', 'SR']], desc: 'その効き目の特殊技を出す' },
  { id: 'stance', cat: 'monster', sec: '立ち回り', phase: 'attack', name: '立ち回り: ◯', tiers: [['この子から攻める', 'N'], ['この子は攻撃しない', 'N'], ['ライフの多い子が先に', 'R'], ['ライフの少ない子は温存', 'R'], ['攻撃は1回だけ', 'N'], ['何回でも攻める', 'SR']], desc: 'その子の前に出る・下がるを決める' },
  { id: 'bEff', cat: 'breeder', sec: 'ブリーダーのカード', phase: 'attack', name: 'ブリーダー: ◯', tiers: [['回復する', 'N'], ['倒れた子を戻す', 'R'], ['攻撃できないを消す', 'N'], ['相手を攻撃できなくする', 'R'], ['相手のガッツを減らす', 'N'], ['両方のガッツを0にする', 'SR'],
    ['山札からガッツへ', 'N'], ['カードを引く', 'N'], ['捨て札から拾う', 'N'], ['手札を引き直す', 'N'], ['もう1回攻撃させる', 'R'], ['合体する', 'SR'], ['付ける札をただにする', 'N'], ['守りを名指しで封じる', 'R'], ['捨て札を山札に戻す', 'N'], ['小さく攻撃する', 'N']], desc: 'その効き目のブリーダーのカードを出す' },
  { id: 'fieldCard', cat: 'breeder', sec: 'ブリーダー', phase: 'attack', name: '全体カードを出す', tiers: [['', 'R']], desc: '場に残る全体カードを出す' },
  { id: 'fieldKind', cat: 'breeder', sec: '全体カード', phase: 'attack', name: '全体カード: ◯', tiers: [['ダメージを足す', 'N'], ['払うガッツを変える', 'N'], ['大きいダメージを封じる', 'R'], ['山札を削る', 'N'], ['純血のプライド', 'N'], ['技の種類を封じる', 'SR'],
    ['持ちょうを変える', 'R'], ['じわじわ減らす', 'N'], ['ガッツの上限', 'N'], ['出すと引く', 'N']], desc: 'その種類の全体カードを場に出す' },
  { id: 'disrupt', cat: 'monster', sec: '崩す', phase: 'attack', name: '崩し: ◯', tiers: [['手札を捨てさせる', 'R'], ['山札を削る', 'R'], ['ガッツを減らす', 'R'], ['番を飛ばす', 'SR']], desc: '相手の手を崩すカードを出す' },
  { id: 'guard', cat: 'monster', sec: '守り', phase: 'guard', name: '守る', tiers: [['', 'N']], start: [''], desc: '攻撃を受けたら守りカードで守る' },
  { id: 'guardFirst', cat: 'monster', sec: '守り', phase: 'guard', name: '◯を先に使う', tiers: [['回避', 'N'], ['防御', 'N'], ['はね返す守り', 'R'], ['半分にする守り', 'R']], desc: '守るとき、その種類のカードで守る' },
  { id: 'guardOver', cat: 'monster', sec: '守り', phase: 'guard', name: 'ダメージ◯以上だけ守る', tiers: [[3, 'N'], [5, 'N'], [7, 'R'], [10, 'R']], desc: 'その数より小さい攻撃は守らない' },
  { id: 'guardDie', cat: 'monster', sec: '守り', phase: 'guard', name: '倒されるときだけ守る', tiers: [['', 'R']], desc: '受けたら倒れるときだけ守る' },
  { id: 'cover', cat: 'monster', sec: '守り', phase: 'guard', name: '味方をかばう', tiers: [['', 'R']], desc: 'かばうカードで、味方への攻撃を受ける' },
  { id: 'noGuard', cat: 'monster', sec: '守り', phase: 'guard', name: '守らない', tiers: [['', 'R']], desc: '守りカードを使わず受ける(カードを残す)' },
  { id: 'save', cat: 'breeder', sec: 'ガッツ', phase: 'guts', name: 'ガッツをためる', tiers: [['', 'N']], start: [''], desc: '手札を多めにガッツへ回す' },
  { id: 'gutsN', cat: 'breeder', sec: 'ガッツ', phase: 'guts', name: 'ガッツを◯枚だけ置く', tiers: [[0, 'N'], [1, 'N'], [2, 'N'], [3, 'N']], desc: 'ガッツの番に置く数を決める' },
  { id: 'keepGuard', cat: 'breeder', sec: 'ガッツ', phase: 'guts', name: '守りカードを3枚まで残す', tiers: [['', 'R']], desc: '回避・防御は3枚までガッツにしない' },   // 2026-11-02 社長「案B 上限つきに」(前は守りの札を全部残して、手札が固まった)
  { id: 'gutsOrder', cat: 'breeder', sec: 'ガッツ', phase: 'guts', name: '◯から置く', tiers: [['重い札', 'N'], ['使えない札', 'N']], desc: 'ガッツにするカードの順を決める' },
  { id: 'stop', cat: 'breeder', sec: '流れ', phase: 'attack', name: '攻撃を止める', tiers: [['', 'N']], start: [''], desc: 'この番の攻撃をここで終える' },
  { id: 'charge', cat: 'monster', sec: '流れ', phase: 'attack', name: '溜め技を使う', tiers: [['', 'R']], desc: '次の技を何倍にするカードを先に使う' },
  { id: 'chargeKind', cat: 'monster', sec: '流れ', phase: 'attack', name: '溜め: ◯', tiers: [['怒り', 'R'], ['次の番の技を倍', 'R']], desc: 'その溜めのカードを先に使う' },
  { id: 'ace', cat: 'breeder', sec: '特別', phase: 'attack', name: '切り札を出す', tiers: [['', 'SR']], desc: '登録した切り札を、手にあれば先に出す' },
  { id: 'holdBreeder', cat: 'breeder', sec: '流れ', phase: 'attack', name: 'ブリーダーのカードを温存する', tiers: [['', 'N']], desc: 'この番はブリーダーのカードを出さない(当たればそれ以外で打つ)' },
]);
// 名前と効果の文(2026-10-30 社長「そもそも戦術カードの効果がわからない。カード名と効果を明確化して」→ 246枚の一覧に「この形で」)。
//   効果は、このファイルの判定(cardTacticCond・cardTacticAttackFits・cardTacticRowAct・cardTacticHabitOf/KnobsOf)の動きどおりに書く。
//   判定を変えたら、ここの文も必ず合わせる。カードの id(保存に書く)は変えない。種類ごとに (段) => [名前, 効果]
const cardTacticUpTo = (v, u = '') => (Number(v) === 0 ? `0${u}` : `${v}${u}以下`); // 0 のときは「0以下」と書かずに「0」(2026-11-02 社長「変な文面多い」)
const CARD_TACTIC_TEXT = Object.freeze({
// ---- 条件(〜なら) ----
any:()=>['いつでも','いつでも当てはまる。組み合わせたカードを、使えるときはいつも使う'],
ko:()=>['倒せる相手がいる','手札の攻撃の技(特殊技は除く)を、いまのガッツで出せば倒せる相手のモンスターがいるとき。その相手を狙う'],
lowest:()=>['ライフが1番少ない相手','相手の場で、残りライフ(数)が1番少ない相手を狙う'],
highest:()=>['ライフが1番多い相手','相手の場で、残りライフ(数)が1番多い相手を狙う'],
strongest:()=>['攻撃が1番強い相手','相手のモンスターのうち、使える技の最大ダメージが1番大きい相手を狙う(手札は見ない)'],
attacker:()=>['前のターンに攻撃してきた相手','直前の相手のターンに攻撃してきた相手のモンスターを狙う'],
leader:()=>['相手のリーダー','相手が1体目(左)に置いたモンスターが残っていれば、それを狙う'],
type:(v)=>[`${v}の相手`,`いま${v}にいる相手のモンスターを狙う`],
blood:(v)=>[`${v}の相手`,`${v}の相手のモンスターを狙う`],
species:()=>['決めた種族の相手','組むときに選んだ種族の、相手のモンスターを狙う(混血は、もとの種族でも当てはまる)'],
foeLife:(v)=>[`相手のライフ${v}%以下`,`残りライフが最大の${v}%以下になっている相手のモンスターがいるとき。その相手を狙う`],
myLife:(v)=>[`味方のライフ${v}%以下`,`残りライフが最大の${v}%以下の自分のモンスターがいるとき。守るカードと組むと、そのモンスターが狙われたときだけ守る`],
myGuts:(v)=>[`自分のガッツ${v}以上`,`自分のガッツが${v}以上のとき`],
foeGutsLe:(v)=>[`相手のガッツ${cardTacticUpTo(v)}`,`相手のガッツが${cardTacticUpTo(v)}のとき`],
foeGutsGe:(v)=>[`相手のガッツ${v}以上`,`相手のガッツが${v}以上のとき(大技が来るのに備える)`],
myHand:(v)=>[`自分の手札${v}枚以上`,`自分の手札が${v}枚以上のとき`],
foeHandGe:(v)=>[`相手の手札${v}枚以上`,`相手の手札が${v}枚以上のとき`],
foeHandLe:(v)=>[`相手の手札${cardTacticUpTo(v,'枚')}`,`相手の手札が${cardTacticUpTo(v,'枚')}のとき`],
myDeck:(v)=>[`自分の山札${v}枚以下`,`自分の山札の残りが${v}枚以下のとき`],
foeDeck:(v)=>[`相手の山札${v}枚以下`,`相手の山札の残りが${v}枚以下のとき`],
guardN:(v)=>[`手札に守りのカード${v}枚以上`,`手札に回避・防御のカードが合わせて${v}枚以上あるとき`],
guardKind:(v)=>[`手札に${v}のカードがある`,`手札に${v}のカードが1枚以上あるとき`],
bigInHand:()=>['手札に大技がある','手札に、払うガッツが4以上の攻撃のカードがあるとき'],
areaInHand:()=>['手札に全体攻撃がある','手札に、相手の全員に当たる攻撃のカードがあるとき'],
breederInHand:()=>['手札にブリーダーのカードがある','手札にブリーダーのカードが1枚以上あるとき'],
turnLe:(v)=>(Number(v)===1?['自分の1ターン目','自分の1回目のターンのとき']:[`自分の${v}ターン目まで`,`自分のターンが1回目から${v}回目までのとき`]),
turnGe:(v)=>[`自分の${v}ターン目から`,`自分のターンが${v}回目以降のとき`],
myAlive:(v)=>[`味方が残り${v}体`,`倒れていない自分のモンスターがちょうど${v}体のとき`],
foeAlive:(v)=>[`相手が残り${v}体`,`倒れていない相手のモンスターがちょうど${v}体のとき`],
koDiff:(v)=>[v==='勝っ'?'倒した数で勝っている':'倒した数で負けている',v==='勝っ'?'倒した相手の数が、倒された味方の数より多いとき':'倒された味方の数が、倒した相手の数より多いとき'],
foeStun:()=>['攻撃できない相手','「攻撃できない」になっていて、次のターンに攻撃してこない相手のモンスターを狙う'],
myStun:()=>['攻撃できない味方がいる','「攻撃できない」になっている自分のモンスターがいるとき'],
foeCharge:()=>['溜めている相手','溜め技を使っていて、次の技のダメージが何倍にもなる相手のモンスターを狙う'],
foeAir:()=>['空中に上がった相手','もとは地上・水中なのに、いま空中になっている相手のモンスターを狙う'],
field:(v)=>[`場に${v}全体カードがある`,`場に、${v==='自分の'?'自分':'相手'}が出した全体カードが残っているとき`],
foeBig:()=>['相手が大技を撃てそう','相手のガッツが4以上で手札があり、相手のモンスターの大技(払うガッツ4以上)を、次のターンにガッツが1増えれば出せるとき'],
myHandLe:(v)=>[`自分の手札${cardTacticUpTo(v,'枚')}`,`自分の手札が${cardTacticUpTo(v,'枚')}のとき`],
breederN:()=>['手札にブリーダーのカード2枚以上','手札にブリーダーのカードが2枚以上あるとき'],
breederUnused:()=>['このターンまだブリーダーのカードを出していない','このターンに、まだブリーダーのカードを出していないとき'],
myGutsLe:(v)=>[`自分のガッツ${cardTacticUpTo(v)}`,`自分のガッツが${cardTacticUpTo(v)}のとき`],
myDiscard:(v)=>[`自分の捨て札${v}枚以上`,`自分の捨て札が${v}枚以上のとき`],
myKo:()=>['倒れた味方がいる','自分のモンスターが1体でも倒れているとき'],
noField:()=>['場に全体カードが無い','自分の全体カードも相手の全体カードも、場に無いとき'],
selfLife:(v)=>[`このモンスターのライフ${v}%以下`,`このカードを入れたモンスターの残りライフが最大の${v}%以下のとき(モンスターの枠に入れたときだけ当てはまる)`],
selfFresh:()=>['このモンスターがこのターンまだ攻撃していない','このカードを入れたモンスターが、このターンにまだ攻撃していないとき(モンスターの枠に入れたときだけ)'],
selfType:(v)=>[`このモンスターがいま${v}`,`このカードを入れたモンスターが、いま${v}にいるとき(モンスターの枠に入れたときだけ)`],
selfStun:()=>['このモンスターが攻撃できない','このカードを入れたモンスターが「攻撃できない」になっているとき(モンスターの枠に入れたときだけ)'],
selfAdv:()=>['このモンスターが得意な相手','このカードを入れたモンスターが出せる手札の技に、相手の特徴(地上・空中・水中)でダメージが倍になるものがあるとき。その相手を狙う(モンスターの枠に入れたときだけ)'],
incoming:(v)=>[`受けるダメージ${v}以上`,`攻撃を受けたとき、受けるダメージの見込みが${v}以上なら(守るかどうかを決めるときだけ見る)`],
incomingKo:()=>['受けると倒れる','攻撃を受けたとき、守らないと倒れるなら(守るかどうかを決めるときだけ見る)'],
incomingArea:()=>['全体攻撃を受けた','受けた攻撃が、全員に当たる攻撃なら(守るかどうかを決めるときだけ見る)'],
// ---- 基本カード(どの手にも当てはまらないときの打ち方) ----
tBalance:()=>['バランス型','攻め・守り・ガッツ・大技・崩し・全体を同じくらいに見て、1番得になるカードを出す。とどめだけ少し優先する'],
tAttack:()=>['攻め型','攻撃をふだんの1.5倍選びやすくする。ガッツはためず、守りのカードも手札に残さない。守るのは、受けると倒れるときだけ'],
tGuard:()=>['守り型','守りのカードを手札に残しやすく(ふだんの1.5倍)、攻撃は控えめ(0.7倍)にする。攻撃を受けたら、守れるときはいつも守る(守っても倒れるのが変わらないときは除く)'],
tSave:()=>['溜め型','ガッツを多めにため(ふだんの1.6倍)、大技を選びやすくする(1.8倍)'],
tDisrupt:()=>['崩し型','相手の手札・山札・ガッツを減らすカードを選びやすくする(ふだんの1.8倍)'],
tBig:()=>['大技型','ダメージの大きい技を選びやすくする(ふだんの1.6倍)'],
tArea:()=>['全体型','全員に当たる攻撃・全体カードを選びやすくする(ふだんの1.6倍)。相手が1体だけのときは全体攻撃を出さない'],
tFinish:()=>['仕留め型','あと少しで倒せる相手への攻撃を選びやすくする(ふだんの1.6倍)'],
tRush:()=>['速攻型','攻撃を選びやすく(ふだんの1.6倍)、大技は控えめ(0.7倍)にする。払うガッツが2以上の技は出さない。守るときも、払うガッツが1以下の守りのカードだけ使う'],
tSteady:()=>['堅実型','守りのカードとガッツを残しやすく(ふだんの1.3倍)、攻撃は控えめ(0.8倍)にする。自分も傷つく技は出さない'],
tJam:()=>['かく乱守り型','相手を崩すカードを選びやすく(ふだんの1.3倍)、守りのカードも手札に残しやすく(1.3倍)する'],
tCalm:()=>['慎重型','いっしょに入れたほかの基本カードの効き目を半分にして、極端な戦い方をしない'],
tFlex:()=>['臨機応変型','ターンごとに場を見て、とどめ・全体攻撃・守り・攻めのどれか1つを強くする'],
tMill:()=>['持久型','相手の山札を削る・相手に引かせる・ガッツを山札へ戻すカードを選びやすくして、相手の山札切れで勝ちを狙う'],
tReckless:()=>['捨て身型','守りのカードを手札に残さず(ふだんの0.5倍)、とどめを選びやすくする(1.3倍)。受けると倒れるとき以外は守らない'],
tHand:()=>['手札を残す型','出したあとに手札が2枚以上残るときだけカードを出す。ターンの終わりに手札をガッツにするときも、2枚は手札に残す'],
tDeck:()=>['山札節約型','カードを引く・山札からガッツへ・手札を引き直す・相手に引かせるカードは出さない'],
tFocus:()=>['一点集中型','ライフの割合が1番低い相手への攻撃を優先して、倒れるまで同じ相手を狙う'],
tSpread:()=>['分散型','全体攻撃を選びやすくし(ふだんの1.4倍)、ライフが1番多い相手への攻撃を優先する'],
tComeback:()=>['逆転型','倒された数で負けている、または味方のライフの合計が半分以下なら、捨て身で戦う(守り0.5倍・とどめ・大技・全体1.3倍)。それ以外は堅く戦う(守り・ガッツ1.2倍)'],
// ---- モンスターカード(この子の手) ----
atk:()=>['1番得な攻撃','このモンスターが出せる攻撃のうち、ダメージ・とどめ・払うガッツを見て、1番得な攻撃をする'],
kind:(v)=>[`${v}の技で攻撃`,`このモンスターの${v}の技のうち、1番得な技で攻撃する`],
cost:(v)=>{const n=v.startsWith('軽い')?'0〜1':v.startsWith('中')?'2〜3':'4以上';const nm=v.startsWith('軽い')?'軽い技':v.startsWith('中')?'中くらいの技':'大技';return [`${nm}で攻撃`,`このモンスターの技のうち、払うガッツが${n}の技のうち、1番得なもので攻撃する`];},
reach:(v)=>[v==='全体攻撃'?'全体攻撃で攻撃':'1体だけに攻撃',v==='全体攻撃'?'このモンスターの、相手の全員に当たる技のうち、1番得な技で攻撃する':'このモンスターの、1体だけに当てる技のうち、1番得な技で攻撃する'],
eff:(v)=>{const d={回避されない:'相手が回避できない技',攻撃できなくする:'当たると相手を攻撃できなくする技',ガッツを減らす:'当たると相手のガッツを減らす技',吸い取る:'相手のライフを吸い取って回復する技','2回攻撃':'もう1回攻撃できるようになる技',防御で減らない:'防御されてもダメージが減らない技',回避されても半分:'回避されても半分のダメージが入る技',種族に強い:'特定の特徴の相手に倍のダメージの技',ダメージを割り振る:'ダメージを相手の何体かに割り振る技','2枚同時':'2枚組でいっしょに出す技',手札に戻る:'当たると手札に戻ってくる技',カード投げ:'カードを投げてダメージを足す技'}[v];return [`「${v}」の技で攻撃`,`このモンスターの、${d}のうち、1番得な技で攻撃する`];},
attach:()=>['付けるカードといっしょに攻撃','技に付けるカードをいっしょに出す攻撃のうち、1番得なものを出す'],
attachKind:(v)=>[`付けるカード(${v})といっしょに攻撃`,`「${v}」の付けるカードをいっしょに出す攻撃のうち、1番得なものを出す`],
spe:(v)=>{const d={味方を回復:'味方のライフを回復する',引く:'カードを引く',空中になる:'空中に上がる',安全になる:'次の攻撃を受けなくなる',まゆと羽化:'まゆになる・羽化する',のりうつる:'相手にのりうつる'}[v];return [`特殊技で${d}`,`このモンスターの特殊技のうち、${d}技を出す`];},
stance:(v)=>({この子から攻める:['このモンスターから攻める','当てはまったら、このモンスターで、1番得な攻撃をする'],この子は攻撃しない:['このモンスターは攻撃しない','当てはまったら、このターンはこのモンスターに攻撃させない(このあとの戦術カード・基本カードでも攻撃させない)'],ライフの多い子が先に:['1番元気なら攻める','このモンスターが味方の中で1番ライフが多いときだけ、このモンスターで、1番得な攻撃をする'],ライフの少ない子は温存:['1番弱っていたら休む','味方が2体以上いて、このモンスターのライフが1番少ないときは、このターンは攻撃させない(休ませる)'],攻撃は1回だけ:['攻撃は1回だけ','このターンにまだ攻撃していなければ攻撃する。1回攻撃したら、このターンはもう攻撃させない'],何回でも攻める:['何回でも攻める','少し損な攻撃でも出して、このモンスターで攻撃を続ける']})[v],
disrupt:(v)=>({手札を捨てさせる:['相手の手札を捨てさせる','相手の手札を捨てさせる・山札の下へ戻すカードを使う'],山札を削る:['相手の山札を削る','相手の山札を削るカードを使う'],ガッツを減らす:['相手のガッツを減らす','相手のガッツを減らす・0にするカードを使う'],番を飛ばす:['相手のターンを飛ばす','相手の次のターンを飛ばすカードを使う']})[v],
guard:()=>['守る','このモンスターが攻撃を受けたら、手札の守りのカードで1番良い守り方をする。守っても倒れるのが変わらないときは、守らずに受ける'],
guardFirst:(v)=>[`${v}で守る`,`このモンスターが攻撃を受けたら、${v==='回避'||v==='防御'?v+'のカード':'「'+v+'」のカード'}だけで守る(そのカードが無ければ、次の戦術カードへ進む)。守っても倒れるのが変わらないときは、守らずに受ける`],
guardOver:(v)=>[`ダメージ${v}以上だけ守る`,`このモンスターが攻撃を受けたとき、受けるダメージの見込みが${v}より小さければ守らずに受ける。${v}以上なら守る`],
guardDie:()=>['倒れるときだけ守る','このモンスターが攻撃を受けたとき、受けても倒れなければ守らずに受ける。倒れるときだけ守る。守っても倒れるのが変わらないときは、守らずに受ける'],
cover:()=>['かばうカードで守る','このモンスターが攻撃を受けたら、かばう・身代わりのカードで守る。守っても倒れるのが変わらないときは、守らずに受ける'],
noGuard:()=>['守らない','このモンスターが攻撃を受けても、守りのカードを使わずに受ける(守りのカードは手札に残す)'],
charge:()=>['溜め技を使う','次の技のダメージを何倍にもするカード(溜め・怒り・次のターンの技を倍)を使う'],
chargeKind:(v)=>((w)=>[`溜め(${w})を使う`,`「${w}」の溜めのカードを使う`])(v==='次の番の技を倍'?'次のターンの技を倍':v), // 段の値(保存に書く)は「次の番の技を倍」のまま。見せる言葉だけ「ターン」(2026-10-30 社長)
// ---- ブリーダーカード ----
bEff:(v)=>{const d={回復する:'味方を回復する',倒れた子を戻す:'倒れたモンスターを場に戻す',攻撃できないを消す:'味方の「攻撃できない」を消す',相手を攻撃できなくする:'相手のモンスターを攻撃できなくする',相手のガッツを減らす:'相手のガッツを減らす',両方のガッツを0にする:'両方のガッツを0にする',山札からガッツへ:'山札からガッツを増やす',カードを引く:'カードを引く',捨て札から拾う:'手札を1枚入れかえる',手札を引き直す:'手札を引き直す',もう1回攻撃させる:'味方にもう1回攻撃させる',合体する:'モンスターを合体させる',付ける札をただにする:'付けるカードの払うガッツを0にする',守りを名指しで封じる:'相手の守りを名指しで封じる',捨て札を山札に戻す:'ガッツを山札に戻して切り直す',小さく攻撃する:'相手にダメージを与える'}[v];return [`ブリーダー: ${d}`,v==='捨て札から拾う'?'手札のブリーダーのカードのうち、手札の1枚を山札に戻して引き直すカードを出す':`手札のブリーダーのカードのうち、${d}カードを出す`];},
fieldCard:()=>['全体カードを出す','手札の全体カード(場に残るカード)を出す'],
fieldKind:(v)=>[`全体カード: ${v}`,`手札の全体カードのうち、「${v}」の全体カードを場に出す`],
save:()=>['ガッツを多めにためる','ターンの終わりに、ふだんより多くの手札をガッツにする'],
gutsN:(v)=>(Number(v)===0?['手札をガッツにしない','ターンの終わりに、手札をガッツにしない。ただし、手札が5枚いっぱいで、そのターンに攻撃もブリーダーのカードも出せなかったときは、守りのカード2枚と切り札、ほかに1枚だけ手札に残して、残りをガッツにする(手札が動かなくなるのを防ぐ)']:[`手札を${v}枚ガッツにする`,`ターンの終わりに、手札を${v}枚だけガッツにする`]),
keepGuard:()=>['守りのカードを3枚まで残す','ターンの終わりに手札をガッツにするとき、回避・防御のカードは3枚まで手札に残す(4枚目からはふだんどおりガッツにする)。手札が5枚いっぱいで、そのターンに攻撃もブリーダーのカードも出せなかったときは、守りのカード3枚と切り札、ほかに1枚だけ手札に残して、残りをガッツにする'],
gutsOrder:(v)=>[v==='重い札'?'重いカードから先にガッツにする':'使えないカードから先にガッツにする',v==='重い札'?'ガッツにする枚数はふだんどおり。払うガッツの多いカードから先にガッツにする':'ガッツにする枚数はふだんどおり。場のモンスターが使えないカードから先にガッツにする'],
stop:()=>['このターンの攻撃をやめる','当てはまったら、このターンはここで攻撃を終える'],
ace:()=>['切り札を出す','登録で選んだ切り札が手札にあれば、先に出す'],
holdBreeder:()=>['ブリーダーのカードを出さない','当てはまったら、このターンはブリーダーのカード(全体カードも)を出さない。ほかのカードはふだんどおり出す'],
});
// ひとことの文(2026-10-31 社長「戦術カードの効果がいまいちわかりづらい」→ 案A「〜とき」「〜する」の一文。表 line-table.md を社長が「このとおり」)。
//   条件は「〜とき」、行動・基本は「〜する」で終わる。画面のカードの表・行・記録はこの一文で出し、今の名前と効果(CARD_TACTIC_TEXT)は「くわしく」に残す。
//   判定は変えない。id(保存に書く)も変えない。種類ごとに (段) => 一文
const cardTacticPct = (v) => (v === 50 ? '半分' : `${v / 10}割`);
const CARD_TACTIC_LINE = Object.freeze({
  // ---- 条件 ----
  any: () => 'いつでも(ほかの条件なしで、いつも)',
  ko: () => 'いまの手札とガッツで倒せる相手がいるとき(その相手を狙う)',
  lowest: () => 'ライフが1番少ない相手を狙うとき',
  highest: () => 'ライフが1番多い相手を狙うとき',
  strongest: () => '1番強い技をもつ相手を狙うとき',
  attacker: () => '前のターンに攻撃してきた相手を狙うとき',
  leader: () => '相手のリーダー(1体目)が残っているとき(その相手を狙う)',
  type: (v) => `${v}にいる相手がいるとき(その相手を狙う)`,
  blood: (v) => `${v}の相手がいるとき(その相手を狙う)`,
  species: () => '決めた種族の相手がいるとき(その相手を狙う)',
  foeLife: (v) => `ライフが${cardTacticPct(v)}以下の相手がいるとき(その相手を狙う)`,
  myLife: (v) => `ライフが${cardTacticPct(v)}以下の味方がいるとき(守るカードと組むと、その味方を守る)`,
  myGuts: (v) => `自分のガッツが${v}以上たまっているとき`,
  foeGutsLe: (v) => (Number(v) === 0 ? '相手のガッツが0のとき' : `相手のガッツが${v}以下しかないとき`),
  foeGutsGe: (v) => `相手のガッツが${v}以上たまっているとき`,
  myHand: (v) => `自分の手札が${v}枚以上あるとき`,
  foeHandGe: (v) => `相手の手札が${v}枚以上あるとき`,
  foeHandLe: (v) => (Number(v) === 0 ? '相手の手札が0枚のとき' : `相手の手札が${v}枚以下しかないとき`),
  myDeck: (v) => `自分の山札が残り${v}枚以下のとき`,
  foeDeck: (v) => `相手の山札が残り${v}枚以下のとき`,
  guardN: (v) => `手札に守りのカードが${v}枚以上あるとき`,
  guardKind: (v) => `手札に${v}のカードがあるとき`,
  bigInHand: () => '手札に大技(ガッツ4以上)があるとき',
  areaInHand: () => '手札に全体攻撃があるとき',
  breederInHand: () => '手札にブリーダーのカードがあるとき',
  turnLe: (v) => (Number(v) === 1 ? '自分の1ターン目のとき(初めのうち)' : `自分の${v}ターン目までのとき(初めのうち)`),
  turnGe: (v) => `自分の${v}ターン目からのとき(終わりのほう)`,
  myAlive: (v) => `味方が残り${v}体のとき`,
  foeAlive: (v) => `相手が残り${v}体のとき`,
  koDiff: (v) => (v === '勝っ' ? '倒した数で勝っているとき' : '倒した数で負けているとき'),
  foeStun: () => '攻撃できない相手がいるとき(その相手を狙う)',
  myStun: () => '攻撃できない味方がいるとき',
  foeCharge: () => '溜めている相手がいるとき(その相手を狙う)',
  foeAir: () => '空中に上がった相手がいるとき(その相手を狙う)',
  field: (v) => `場に${v}全体カードがあるとき`,
  foeBig: () => '相手の大技が来そうなとき',
  myHandLe: (v) => (Number(v) === 0 ? '自分の手札が0枚のとき' : `自分の手札が${v}枚以下しかないとき`),
  breederN: () => '手札にブリーダーのカードが2枚以上あるとき',
  breederUnused: () => 'このターン、まだブリーダーのカードを出していないとき',
  myGutsLe: (v) => (Number(v) === 0 ? '自分のガッツが0のとき' : `自分のガッツが${v}以下しかないとき`),
  myDiscard: (v) => `自分の捨て札が${v}枚以上たまったとき`,
  myKo: () => '倒れた味方がいるとき',
  noField: () => '場に全体カードが1枚も無いとき',
  selfLife: (v) => `このモンスターのライフが${cardTacticPct(v)}以下のとき`,
  selfFresh: () => 'このモンスターが、このターンまだ攻撃していないとき',
  selfType: (v) => `このモンスターがいま${v}にいるとき`,
  selfStun: () => 'このモンスターが攻撃できないとき',
  selfAdv: () => 'このモンスターの得意な相手がいるとき(ダメージが倍になる相手を狙う)',
  incoming: (v) => `${v}ダメージ以上の攻撃を受けたとき`,
  incomingKo: () => '受けると倒れる攻撃が来たとき',
  incomingArea: () => '全体攻撃を受けたとき',
  // ---- 基本 ----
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
  // ---- モンスター ----
  atk: () => '1番良い技で攻撃する',
  kind: (v) => `${v}の技で攻撃する`,
  cost: (v) => (/^軽い/.test(v) ? '軽い技(ガッツ0〜1)で攻撃する' : /^中/.test(v) ? '中くらいの技(ガッツ2〜3)で攻撃する' : '大技(ガッツ4以上)で攻撃する'),
  reach: (v) => (v === '全体攻撃' ? '全体攻撃で攻撃する' : '1体だけを狙う技で攻撃する'),
  eff: (v) => `「${v}」の技で攻撃する`,
  attach: () => '付けるカードといっしょに攻撃する',
  attachKind: (v) => `「${v}」の付けるカードといっしょに攻撃する`,
  spe: (v) => ({ 味方を回復: '特殊技で味方を回復する', 引く: '特殊技でカードを引く', 空中になる: '特殊技で空中に上がる', 安全になる: '特殊技で次の攻撃を受けなくする', まゆと羽化: '特殊技でまゆになる・羽化する', のりうつる: '特殊技でのりうつる' }[v] || `特殊技(${v})を使う`),
  stance: (v) => ({ この子から攻める: 'このモンスターから先に攻撃する', この子は攻撃しない: 'このモンスターは攻撃しない', ライフの多い子が先に: 'このモンスターのライフが味方で1番多いとき、攻撃する', ライフの少ない子は温存: 'このモンスターのライフが味方で1番少ないとき、攻撃させずに休ませる', 攻撃は1回だけ: 'このターンの攻撃は1回だけにする', 何回でも攻める: '出せるだけ何回でも攻撃する' }[v] || v),
  disrupt: (v) => ({ 手札を捨てさせる: '相手の手札を捨てさせる', 山札を削る: '相手の山札を減らす', ガッツを減らす: '相手のガッツを減らす', 番を飛ばす: '相手のターンを飛ばす' }[v] || v),
  guard: () => '攻撃を受けたら、1番良い守り方で守る',
  guardFirst: (v) => `攻撃を受けたら、${v}のカードで守る`,
  guardOver: (v) => `${v}ダメージ以上の攻撃だけ守る(小さい攻撃は受ける)`,
  guardDie: () => '受けると倒れるときだけ守る',
  cover: () => 'かばう・身代わりのカードで守る',
  noGuard: () => '守らずに受ける(守りのカードは手札に残す)',
  charge: () => '溜め技で、次の技を強くする',
  chargeKind: (v) => `溜め(${v === '次の番の技を倍' ? '次のターンの技を倍' : v})で、次の技を強くする`,
  // ---- ブリーダー ----
  bEff: (v) => `ブリーダーのカードで${CARD_TACTIC_TEXT.bEff(v)[0].replace(/^ブリーダー: /, '')}`,
  fieldCard: () => '全体カードを場に出す',
  fieldKind: (v) => `全体カード「${v}」を場に出す`,
  save: () => 'ターンの終わりに、手札を多めにガッツにする',
  gutsN: (v) => (Number(v) === 0 ? '手札をガッツにしない(何もできず手札がいっぱいのときだけ入れかえる)' : `手札を${v}枚だけガッツにする`),
  keepGuard: () => '守りのカードは3枚まで、ガッツにしないで手札に残す',
  gutsOrder: (v) => (v === '重い札' ? '重いカードから先にガッツにする' : '使えないカードから先にガッツにする'),
  stop: () => 'このターンの攻撃をやめる',
  ace: () => '切り札を先に出す',
  holdBreeder: () => 'このターンはブリーダーのカードを出さない',
});
const cardTacticTextOf = (g, v) => {
  const t = CARD_TACTIC_TEXT[g.id] ? CARD_TACTIC_TEXT[g.id](v) : null;
  return t ? { name: t[0], desc: t[1] } : { name: v === '' ? g.name : g.name.replace('◯', String(v)), desc: g.desc };
};
// カードのid は「種類.段」(段の無いカードは種類だけ)。保存(mh_card_tactics_v1)にこのまま書くので、変えない
const cardTacticCardId = (g, v) => (v === '' ? g.id : `${g.id}.${v}`);
const CARD_TACTIC_CARDS = Object.freeze(CARD_TACTIC_GROUPS.flatMap((g) => g.tiers.map(([v, r]) => Object.freeze({
  id: cardTacticCardId(g, v), g: g.id, cat: g.cat, sec: g.sec, phase: g.phase || null, v,
  ...cardTacticTextOf(g, v), line: CARD_TACTIC_LINE[g.id] ? CARD_TACTIC_LINE[g.id](v) : '', r, start: (g.start || []).includes(v),
}))));
const CARD_TACTIC_BY_ID = Object.freeze(Object.fromEntries(CARD_TACTIC_CARDS.map((c) => [c.id, c])));
const CARD_TACTIC_START = Object.freeze(CARD_TACTIC_CARDS.filter((c) => c.start).map((c) => c.id));
// 2026-11-06 10:36〜(#4623)のあいだだけ配っていた別の id。その間に引いた・組んだカードも、元の id のカードとして読む(保存は書き換えない)
const CARD_TACTIC_ID_ALIAS = Object.freeze({
  'stance.このモンスターは攻撃しない': 'stance.この子は攻撃しない',
  'stance.ライフの多いモンスターが先に': 'stance.ライフの多い子が先に',
  'stance.ライフの少ないモンスターは温存': 'stance.ライフの少ない子は温存',
  'bEff.倒れたモンスターを戻す': 'bEff.倒れた子を戻す',
});
const cardTacticCanonId = (id) => (typeof id === 'string' && Object.prototype.hasOwnProperty.call(CARD_TACTIC_ID_ALIAS, id) ? CARD_TACTIC_ID_ALIAS[id] : id);
const cardTacticOf = (id0) => { const id = cardTacticCanonId(id0); return typeof id === 'string' && Object.prototype.hasOwnProperty.call(CARD_TACTIC_BY_ID, id) ? CARD_TACTIC_BY_ID[id] : null; };

// 枠の形(2026-10-29 社長: 基本カードはメイン1+サブ2・ブリーダーの枠・モンスター1体ごとの枠)
//   { base:[メイン, サブ1, サブ2](カードidか null), breeder:[行], mons:[[行],[行],[行]] }(mons は場の左・真ん中・右の子)
//   行 … { c: 条件カード, a: 行動カード, on, sp(「種族を決めた相手」のときの種族) }。ブリーダーの枠にはブリーダーカード、モンスターの枠にはモンスターカードだけ
//   数の上限: 基本3・ブリーダー3行・モンスター5行(開いている数はレベルで決まる。96 の cardLevelFrames)
const CARD_TACTIC_FRAME_MAX = Object.freeze({ base: 3, breeder: 3, mon: 5 });
const cardTacticNormalizeRows = (raw, cat, max) => (Array.isArray(raw) ? raw : []).map((r) => {
  if (!r || typeof r !== 'object') return null;
  const c = cardTacticOf(r.c), a = cardTacticOf(r.a);
  if (!c || !a || c.cat !== 'cond' || a.cat !== cat) return null;
  const row = { c: c.id, a: a.id, on: r.on !== false };
  if (c.g === 'species') { if (typeof r.sp !== 'string' || !r.sp) return null; row.sp = r.sp.slice(0, 32); }
  return row;
}).filter(Boolean).slice(0, max);
const cardTacticNormalizeFrames = (raw) => {
  const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const base = [0, 1, 2].map((i) => { const c = cardTacticOf(Array.isArray(r.base) ? r.base[i] : null); return c && c.cat === 'base' ? c.id : null; });
  const mons = [0, 1, 2].map((i) => cardTacticNormalizeRows(Array.isArray(r.mons) ? r.mons[i] : null, 'monster', CARD_TACTIC_FRAME_MAX.mon));
  return { base, breeder: cardTacticNormalizeRows(r.breeder, 'breeder', CARD_TACTIC_FRAME_MAX.breeder), mons };
};
// 入れたカードの数(基本カード+ON の行)。賢さに数える
const cardTacticFilled = (frames) => {
  const f = cardTacticNormalizeFrames(frames);
  return f.base.filter(Boolean).length + f.breeder.filter((x) => x.on).length + f.mons.reduce((a, rows) => a + rows.filter((x) => x.on).length, 0);
};

// ---- 賢さ(2026-10-30 社長「戦術カードなしでエキスパートクラスで、そこから上がっていってマスター超え」・段の名前は本編のチャレンジモード)----
//   EXPERT … 何もセットしない〜基本1枚 / MASTER … 基本2枚以上、またはちゃんと効く戦術カード4枚以上 /
//   GRAND MASTER … 基本2枚+効く6枚以上 / HELL … 基本2枚+効く9枚以上 / LEGEND … 基本3枚+効く10枚以上
//   (2026-11-04 社長 案B。前は GRAND MASTER・HELL も基本3枚で、3枚目はカードランク30まで開かないので、みんな MASTER で止まっていた)
//   (前は EASY〜MASTER と、何も入れていないときの「でたらめ」だった)。MASTER を超える段は先読みで強くする(82-card-share-core の CARD_SHARE_SEARCH)
const CARD_TACTIC_SMART = Object.freeze(['expert', 'master', 'grandmaster', 'hell', 'legend']);
// ---- 賢さに数えないセット(2026-10-29 社長 案A「ちゃんと効くカードだけ数える」) ----
//   ・場面が合わない … 守るときだけの条件(受けるダメージ・受けると倒れる・全体攻撃を受けた)を守り以外の手と組んだ /
//                    「この子の◯◯」の条件をブリーダーの枠に入れた(その子がいないので当たらない)
//   ・同じもの … 同じ条件と手(と種族)の組み合わせは、いくつセットしても1つと数える(3体の枠へのコピーも)
//   ・ほとんど当たらない … 試合で当たる割合が2%に届かない条件(助手どうし42試合で測った。2026-10-29 ルールくん)。
//                        全体カード・有利な相手のように、自分のデッキ次第で当たり方が変わる条件は入れない
const CARD_TACTIC_GUARD_ONLY_CONDS = Object.freeze(['incoming', 'incomingKo', 'incomingArea']);
const CARD_TACTIC_SELF_CONDS = Object.freeze(['selfLife', 'selfFresh', 'selfType', 'selfStun', 'selfAdv']);
const CARD_TACTIC_RARE_CONDS = Object.freeze(['turnGe.15', 'myLife.10', 'foeLife.10', 'selfLife.10', 'selfStun', 'myStun', 'foeStun', 'foeCharge', 'foeAir', 'incomingArea']);
// 枠ごとのセットに、数えない理由を付ける(数えるものは null)。{ breeder:[理由|null], mons:[[理由|null]×行]×3 }。組む画面の小さい文字にも使う
const cardTacticUncounted = (frames) => {
  const f = cardTacticNormalizeFrames(frames);
  const seen = new Set();
  const why = (row, where) => {
    if (!row.on) return null;
    const c = cardTacticOf(row.c), a = cardTacticOf(row.a);
    if (!c || !a) return '場面が合わない';
    if (CARD_TACTIC_GUARD_ONLY_CONDS.includes(c.g) && a.phase !== 'guard') return '場面が合わない';
    if (where === 'breeder' && CARD_TACTIC_SELF_CONDS.includes(c.g)) return '場面が合わない';
    if (CARD_TACTIC_RARE_CONDS.includes(c.id)) return 'ほとんど当たらない';
    const key = `${row.c}|${row.a}|${row.sp || ''}`;
    if (seen.has(key)) return '同じものが入っている';
    seen.add(key);
    return null;
  };
  return { breeder: f.breeder.map((r) => why(r, 'breeder')), mons: f.mons.map((rows) => rows.map((r) => why(r, 'mon'))) };
};
// 賢さに数えるセットの数(ON で、数えない理由が無いもの)
const cardTacticCountedRows = (frames) => {
  const f = cardTacticNormalizeFrames(frames);
  const u = cardTacticUncounted(f);
  return f.breeder.filter((r, i) => r.on && !u.breeder[i]).length + f.mons.reduce((a, rows, mi) => a + rows.filter((r, i) => r.on && !u.mons[mi][i]).length, 0);
};
const cardTacticSmartLevel = (frames) => {
  const f = cardTacticNormalizeFrames(frames);
  const base = f.base.filter(Boolean).length;
  const rows = cardTacticCountedRows(f);
  if (base >= 3 && rows >= 10) return 'legend';
  if (base >= 2 && rows >= 9) return 'hell';
  if (base >= 2 && rows >= 6) return 'grandmaster';
  if (base >= 2 || rows >= 4) return 'master';
  return 'expert';
};
// みんなのデッキの登録に載せる短い形(表の tactics は 2000 バイトまで)。{ b:[基本], r:[[c,a,on,sp?]], m:[[[…]]×3] }
const cardTacticPackFrames = (frames) => {
  const f = cardTacticNormalizeFrames(frames);
  const row = (x) => (x.sp ? [x.c, x.a, x.on ? 1 : 0, x.sp] : [x.c, x.a, x.on ? 1 : 0]);
  return { b: f.base, r: f.breeder.map(row), m: f.mons.map((rows) => rows.map(row)) };
};
const cardTacticUnpackFrames = (v) => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const row = (x) => (Array.isArray(x) ? { c: x[0], a: x[1], on: x[2] !== 0, ...(typeof x[3] === 'string' ? { sp: x[3] } : {}) } : null);
  return cardTacticNormalizeFrames({ base: r.b, breeder: (Array.isArray(r.r) ? r.r : []).map(row), mons: (Array.isArray(r.m) ? r.m : []).map((rows) => (Array.isArray(rows) ? rows.map(row) : [])) });
};
// 何も入れていないデッキ(賢さ 'random'): 出せる手からランダム(社長「設定しないとめちゃくちゃ弱い」)
const cardTacticRandomAct = (db, st, policy, rand = Math.random) => {
  if (st.pending) return rand() < 0.5 ? { type: 'pass' } : cardAiChooseGuard(db, st, policy, rand, { force: true, only: () => rand() < 0.5 });
  if (st.phase === 'guts') { const hand = st.players[st.active].hand; return { type: 'guts', hand: hand.map((_, i) => i).filter(() => rand() < 0.4).slice(0, cardAiGutsCap(st.players[st.active])) }; }
  const opts = cardAiAttackChoices(db, st, policy);
  if (!opts.length || rand() < 0.2) return { type: 'endAttacks' };
  return cardAiFillBind(db, st, opts[Math.floor(rand() * opts.length)], policy);
};

// ---- 基本カードの型 → くせ ----
// メインはそのまま、サブは倍率の上げ下げを3分の1ずつ効かせる(2026-10-29 社長「メイン1+サブ2」・ツナグ案)。上限は ×2・下限は ×0.3
//   慎重型 … ほかの型の効きを半分に(サブなら6分の1減らす)/ 臨機応変型・持久型 … メインならいつも、サブなら3回に1回の番
const CARD_TACTIC_DIMS = Object.freeze(['attack', 'keepGuard', 'saveGuts', 'big', 'disrupt', 'area', 'finish']);
const CARD_TACTIC_SUB_W = 1 / 3;
// 登録デッキ(cardSharePolicy の gambitOnHabit): 基本カードは、くせ(メインの基本カードの型。強さごとの調整ずみ)の上に足す(2026-11-02 社長 ア)
// 登録したくせと同じ型の基本カード(例: くせ みゅあ に攻め型)は、くせにもう入っているので二重に足さない(足すと「守るのは倒れるときだけ」が重なり、みゅあの MASTER が 50→36%)
const cardTacticSameAsHabit = (c, habitId) => !!habitId && !!c && ((CARD_TACTIC_GROUPS.find((x) => x.id === c.g) || {}).habit === habitId);
// 行に当たっても、MASTER の点で、いちばん良い手よりこれ以上低い手は出さない(行は「強く勧める」。2026-11-02 社長 イ)
const CARD_TACTIC_ROW_LOSS_MAX = 2;
const cardTacticPresetOf = (card) => {
  const g = CARD_TACTIC_GROUPS.find((x) => x.id === card.g) || {};
  if (g.habit) return { ...(CARD_AI_HABITS[g.habit] || {}) };
  if (g.mul) return { ...g.mul };
  return {};
};
// mainHabit … 助手の EXPERT・MASTER(cardAiPolicy の gambitKeepMain): メインの型は今のくせ(強さごとの調整ずみ)をそのまま使い、サブだけを足す
//   when … 助手の EXPERT・MASTER: サブごとの「効く場面」(CARD_AI_TACTIC_WHEN の名前)。その場面では、サブを3分の1でなく丸ごと効かせる
const cardTacticHabitOf = (base, st = null, p = 0, mainHabit = null, when = null, onHabit = false, habitId = null) => {
  const subW = (i) => (st && Array.isArray(when) && typeof when[i] === 'string' && typeof cardAiTacticWhenHit === 'function' && cardAiTacticWhenHit(when[i], st, p) ? 1 : CARD_TACTIC_SUB_W);
  const list = (Array.isArray(base) ? base : []).map((id, i) => ({ c: cardTacticOf(id), w: i === 0 ? 1 : subW(i), main: i === 0 })).filter((x) => x.c && x.c.cat === 'base');
  if (!list.length) return null;
  const h = Object.fromEntries(CARD_TACTIC_DIMS.map((d) => [d, mainHabit && Number.isFinite(mainHabit[d]) ? mainHabit[d] : 1]));
  if (mainHabit && mainHabit.flex) h.flex = true;
  if (mainHabit && mainHabit.mill) h.mill = mainHabit.mill;
  list.forEach(({ c, w, main }) => { if (mainHabit && main && !onHabit) return; if (onHabit && cardTacticSameAsHabit(c, habitId)) return; const pre = cardTacticPresetOf(c); CARD_TACTIC_DIMS.forEach((d) => { if (Number.isFinite(pre[d])) h[d] *= 1 + (pre[d] - 1) * w; }); });
  const calm = list.filter((x) => x.c.g === 'tCalm').reduce((a, x) => a * (1 - 0.5 * x.w), 1);
  CARD_TACTIC_DIMS.forEach((d) => { h[d] = Math.min(2, Math.max(0.3, 1 + (h[d] - 1) * calm)); });
  const turn = st ? cardTacticOwnTurn(st, p) : 0;
  const some = (g) => list.some((x) => x.c.g === g && (x.w === 1 || turn % 3 === 0));
  if (some('tFlex')) h.flex = true;
  const mill = list.filter((x) => x.c.g === 'tMill').reduce((a, x) => a + x.w, 0);
  if (mill) h.mill = Math.min(1, Math.max(h.mill || 0, mill));
  // 逆転型: 倒された数で負けている・ライフの合計が半分以下なら捨て身(守り×0.5・とどめ・大技・全体×1.3)、それまでは堅く(守り・ガッツ×1.2)
  const back = list.find((x) => x.c.g === 'tComeback');
  if (back && st) {
    const me = st.players[p], op = st.players[cardOther(p)];
    const life = me.mons.reduce((a, m) => a + Math.max(0, m.life), 0), max = me.mons.reduce((a, m) => a + m.max, 0);
    const losing = me.mons.filter((m) => m.ko).length > op.mons.filter((m) => m.ko).length || life * 2 <= max;
    const k = (x) => 1 + (x - 1) * back.w;
    if (losing) { h.keepGuard *= k(0.5); h.finish *= k(1.3); h.big *= k(1.3); h.area *= k(1.3); } else { h.keepGuard *= k(1.2); h.saveGuts *= k(1.2); }
  }
  return h;
};
// 基本カードの細かいくせ(knob)。メインはいつも、サブは3回に1回の番(臨機応変型・持久型と同じ)
//   skipMain … 助手の EXPERT・MASTER: メインの型は今の打ち方のままなので、メインの細かいくせは足さない
//   (足すと、みゅあ(攻め型: 倒れるときだけ守る)が MASTER 50→28%・ドラ(守り型: いつも守る)が EXPERT 53→39% に落ちた。2026-10-29 60戦で測った)
const cardTacticKnobsOf = (base, st = null, p = 0, skipMain = false, habitId = null) => {
  const turn = st ? cardTacticOwnTurn(st, p) : 0;
  const out = {};
  (Array.isArray(base) ? base : []).forEach((id, i) => {
    const c = cardTacticOf(id);
    if (!c || c.cat !== 'base' || (i > 0 && turn % 3 !== 0) || (i === 0 && skipMain) || cardTacticSameAsHabit(c, habitId)) return;
    const g = CARD_TACTIC_GROUPS.find((x) => x.id === c.g) || {};
    Object.assign(out, g.knob || {});
  });
  return out;
};

// ---- 場を見る ----
const cardTacticOwnTurn = (st, p) => Math.max(0, Math.floor((st.turn + (p === st.first ? 1 : 0)) / 2));
const cardTacticAlive = (pl) => pl.mons.map((m, i) => (m.ko ? -1 : i)).filter((i) => i >= 0);
// その子が使える攻撃の札の最大ダメージ(カードの表から。手札は見ない)
const cardTacticMaxDamage = (db, mon) => {
  let best = 0;
  Object.values((db && db.cards) || {}).forEach((c) => { if (c && cardIsAttackKind(c.kind) && cardUsableBy(c, mon)) best = Math.max(best, c.damage || 0); });
  return best;
};
const cardTacticBigCost = 4;
const cardTacticIsBig = (st, c) => !!c && cardIsAttackKind(c.kind) && cardFieldCostOf(st, c.guts || 0) >= cardTacticBigCost;

// 条件を見る。当たらなければ null、当たれば { foes, mine }(標的が無い条件は両方 null)
// fctx … { mi(その枠の子の番号。ブリーダーの枠は null), phase }
const cardTacticCond = (db, st, p, card, row, fctx = {}) => {
  const me = st.players[p], opp = st.players[cardOther(p)];
  const foesAlive = cardTacticAlive(opp), mineAlive = cardTacticAlive(me);
  const hit = (ok) => (ok ? { foes: null, mine: null } : null);
  const foes = (list) => (list.length ? { foes: list, mine: null } : null);
  const mine = (list) => (list.length ? { foes: null, mine: list } : null);
  const v = card.v;
  const hand = me.hand.map((n) => cardOf(db, n)).filter(Boolean);
  const guts = me.guts.length;
  switch (card.g) {
    case 'any': return hit(true);
    case 'ko': {
      const ready = hand.filter((c) => cardIsAttackKind(c.kind) && c.kind !== 'spe' && cardFieldCostOf(st, c.guts || 0) <= guts && me.mons.some((m) => !m.ko && cardUsableBy(c, m)));
      return foes(foesAlive.filter((j) => ready.some((c) => (c.damage || 0) >= opp.mons[j].life)));
    }
    case 'lowest': case 'highest': {
      if (!foesAlive.length) return null;
      const pickV = card.g === 'lowest' ? Math.min(...foesAlive.map((j) => opp.mons[j].life)) : Math.max(...foesAlive.map((j) => opp.mons[j].life));
      return foes(foesAlive.filter((j) => opp.mons[j].life === pickV));
    }
    case 'strongest': {
      if (!foesAlive.length) return null;
      const dm = foesAlive.map((j) => ({ j, d: cardTacticMaxDamage(db, opp.mons[j]) }));
      const top = Math.max(...dm.map((x) => x.d));
      return foes(dm.filter((x) => x.d === top).map((x) => x.j));
    }
    case 'attacker': return foes(foesAlive.filter((j) => (opp.mons[j].attacks || 0) > 0)); // 相手の子の攻撃の数は、相手の番のはじめに 0 に戻る(自分の番の間は前の番の数)
    case 'leader': return foes(foesAlive.filter((j) => j === 0));
    case 'type': { const t = { 地上: 'ground', 空中: 'air', 水中: 'water' }[v]; return foes(foesAlive.filter((j) => cardMonType(opp.mons[j], st.turn) === t)); }
    case 'blood': return foes(foesAlive.filter((j) => (v === '純血' ? cardIsPureMon(opp.mons[j]) : !cardIsPureMon(opp.mons[j]))));
    case 'species': return foes(foesAlive.filter((j) => row && row.sp && (opp.mons[j].species === row.sp || opp.mons[j].main === row.sp)));
    case 'foeLife': return foes(foesAlive.filter((j) => opp.mons[j].life * 100 <= opp.mons[j].max * v));
    case 'myLife': return mine(mineAlive.filter((i) => me.mons[i].life * 100 <= me.mons[i].max * v));
    case 'myGuts': return hit(guts >= v);
    case 'foeGutsLe': return hit(opp.guts.length <= v);
    case 'foeGutsGe': return hit(opp.guts.length >= v);
    case 'myHand': return hit(me.hand.length >= v);
    case 'foeHandGe': return hit(opp.hand.length >= v);
    case 'foeHandLe': return hit(opp.hand.length <= v);
    case 'myDeck': return hit(me.deck.length <= v);
    case 'foeDeck': return hit(opp.deck.length <= v);
    case 'guardN': return hit(hand.filter((c) => cardIsGuardKind(c.kind)).length >= v);
    case 'guardKind': return hit(hand.some((c) => c.kind === (v === '回避' ? 'dge' : 'blk')));
    case 'bigInHand': return hit(hand.some((c) => cardTacticIsBig(st, c)));
    case 'areaInHand': return hit(hand.some((c) => cardIsAttackKind(c.kind) && cardHasEff(c, 'area')));
    case 'breederInHand': return hit(hand.some((c) => c.user === 'breeder'));
    case 'turnLe': return hit(cardTacticOwnTurn(st, p) <= v);
    case 'turnGe': return hit(cardTacticOwnTurn(st, p) >= v);
    case 'myAlive': return hit(mineAlive.length === v);
    case 'foeAlive': return hit(foesAlive.length === v);
    case 'koDiff': { const took = opp.mons.filter((m) => m.ko).length, lost = me.mons.filter((m) => m.ko).length; return hit(v === '勝っ' ? took > lost : lost > took); }
    case 'foeStun': return foes(foesAlive.filter((j) => opp.mons[j].stunTurn > st.turn));
    case 'myStun': return mine(mineAlive.filter((i) => me.mons[i].stunTurn >= st.turn));
    case 'foeCharge': return foes(foesAlive.filter((j) => { const m = opp.mons[j]; return !!m.charge || !!(m.mult && m.mult.turn > st.turn); }));
    case 'foeAir': return foes(foesAlive.filter((j) => { const m = opp.mons[j]; return m.type !== 'air' && cardMonType(m, st.turn) === 'air'; }));
    case 'field': return hit(!!st.field && (v === '自分の' ? st.field.p === p : st.field.p !== p));
    case 'foeBig': {
      // 相手の場の子が使える大技(ガッツ4以上)のうち、いまの相手のガッツで払えるものがある
      const g = opp.guts.length;
      if (g < cardTacticBigCost || !opp.hand.length) return null;
      return hit(Object.values(db.cards || {}).some((c) => cardTacticIsBig(st, c) && cardFieldCostOf(st, c.guts || 0) <= g + 1 && foesAlive.some((j) => cardUsableBy(c, opp.mons[j]))));
    }
    case 'myHandLe': return hit(me.hand.length <= v);
    case 'breederN': return hit(hand.filter((c) => c.user === 'breeder').length >= 2);
    case 'breederUnused': return hit(!me.breederUsed);
    case 'myGutsLe': return hit(guts <= v);
    case 'myDiscard': return hit(me.discard.length >= v);
    case 'myKo': return hit(me.mons.some((m) => m.ko));
    case 'noField': return hit(!st.field);
    case 'selfLife': case 'selfFresh': case 'selfType': case 'selfStun': case 'selfAdv': {
      const mi = fctx.mi;
      const m = Number.isInteger(mi) ? me.mons[mi] : null;
      if (!m || m.ko) return null;
      if (card.g === 'selfLife') return hit(m.life * 100 <= m.max * v);
      if (card.g === 'selfFresh') return hit(!(m.attacks > 0));
      if (card.g === 'selfType') return hit(cardMonType(m, st.turn) === { 地上: 'ground', 空中: 'air', 水中: 'water' }[v]);
      if (card.g === 'selfStun') return hit(m.stunTurn >= st.turn);
      // 有利な相手: この子が使える手札の技に、その相手の特徴で倍になるもの(multVs)がある
      return foes(foesAlive.filter((j) => hand.some((c) => cardUsableBy(c, m) && (c.effects || []).some((e) => e && e.t === 'multVs' && e.type === cardMonType(opp.mons[j], st.turn)))));
    }
    case 'incoming': case 'incomingKo': case 'incomingArea': {
      if (!st.pending || st.pending.defender !== p) return null;
      const dmg = cardAiIncomingDamage(db, st);
      const pd = st.pending, tgt = pd.targets[pd.ti];
      const target = tgt ? st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m] : null;
      if (card.g === 'incoming') return hit(dmg >= v);
      if (card.g === 'incomingKo') return hit(!!target && target.life <= dmg);
      return hit(cardHasEff(cardOf(db, pd.main), 'area'));
    }
    default: return null;
  }
};

// ---- 行動 ----
// 攻撃の手が、その行動に合うか(o … 攻撃の候補。main … 主の札)
const CARD_TACTIC_EFF = Object.freeze({
  回避されない: ['noEvade'], 攻撃できなくする: ['stunOnHit', 'stunTarget', 'stunAllEnemies'], ガッツを減らす: ['gutsLossOnHit', 'oppGutsLoss'],
  吸い取る: ['drain'], '2回攻撃': ['extraAttack', 'extraAttackTarget', 'unlimitedAttacks'], 防御で減らない: ['noBlockReduce'], 回避されても半分: ['halfOnEvade'],
  種族に強い: ['multVs'], ダメージを割り振る: ['split'], '2枚同時': ['pair', 'combo', 'requires'], 手札に戻る: ['returnOnHit'], カード投げ: ['tossBonus'],
});
// ブリーダーのカードの効き目ごと(小さく攻撃する はダメージのある札)
const CARD_TACTIC_BEFF = Object.freeze({
  回復する: ['heal'], 倒れた子を戻す: ['revive'], 攻撃できないを消す: ['unstunTarget'], 相手を攻撃できなくする: ['stunTarget'], 相手のガッツを減らす: ['oppGutsLoss'],
  両方のガッツを0にする: ['gutsZeroBoth'], 山札からガッツへ: ['rush', 'deckToGuts'], カードを引く: ['draw'], 捨て札から拾う: ['choose'], 手札を引き直す: ['refresh'],
  もう1回攻撃させる: ['extraAttackTarget'], 合体する: ['fuse'], 付ける札をただにする: ['attachFree'], 守りを名指しで封じる: ['attachBind'], 捨て札を山札に戻す: ['gutsToDeckShuffle'],
});
const CARD_TACTIC_FIELD = Object.freeze({
  ダメージを足す: 'fieldDmg', 払うガッツを変える: 'fieldCost', 大きいダメージを封じる: 'fieldBanDmg', 山札を削る: 'fieldMill', 純血のプライド: 'fieldPurePride',
  技の種類を封じる: 'fieldBanKind', 持ちょうを変える: 'fieldType', じわじわ減らす: 'fieldBurn', ガッツの上限: 'fieldGutsMax', 出すと引く: 'fieldDrawOnPlay',
});
const CARD_TACTIC_ATTACH = Object.freeze({ ダメージを上げる: ['attachMult', 'attachAdd'], 回避させない: ['attachNoEvade', 'attachNoGuard', 'attachNoBlockReduce'], ガッツを軽くする: ['attachCost', 'attachCostHalf', 'attachFree'] });
const CARD_TACTIC_SPE = Object.freeze({ 味方を回復: ['heal'], 引く: ['draw'], 空中になる: ['form', 'becomeAir'], 安全になる: ['safe'], まゆと羽化: ['cocoon', 'emerge'], のりうつる: ['possess'] });
const CARD_TACTIC_CHARGE = Object.freeze({ 怒り: ['rage'], 次の番の技を倍: ['nextTurnMult'] });
const CARD_TACTIC_GUARD_EFF = Object.freeze({ はね返す守り: ['reflect'], 半分にする守り: ['reduceHalf'] });
const CARD_TACTIC_DISRUPT = Object.freeze({
  手札を捨てさせる: ['discardOpp', 'peekPick', 'discardBothHands', 'oppHandToDeckBottom'], 山札を削る: ['millOpp', 'fieldMill'],
  ガッツを減らす: ['oppGutsLoss', 'gutsLossOnHit', 'gutsZeroBoth'], 番を飛ばす: ['skipTurn'],
});
const cardTacticAttackFits = (db, st, act, o) => {
  const me = st.players[st.active];
  const main = cardOf(db, me.hand[o.hand[0]]);
  if (!main) return false;
  const cards = o.hand.map((i) => cardOf(db, me.hand[i])).filter(Boolean);
  const v = act.v;
  switch (act.g) {
    case 'atk': return o.type === 'attack' || (o.type === 'breeder' && (main.damage || 0) > 0);
    case 'kind': return o.type === 'attack' && main.kind === { ちから: 'pow', かしこさ: 'int', 特殊: 'spe' }[v];
    case 'cost': { if (o.type !== 'attack') return false; const g = cardActionCost(db, st, st.active, me.hand, o.hand, o.mon); return v.startsWith('軽い') ? g <= 1 : v.startsWith('中') ? g >= 2 && g <= 3 : g >= cardTacticBigCost; }
    case 'reach': return o.type === 'attack' && (v === '全体攻撃' ? cardHasEff(main, 'area') : !cardHasEff(main, 'area'));
    case 'eff': return cards.some((c) => (CARD_TACTIC_EFF[v] || []).some((t) => cardHasEff(c, t)));
    case 'attach': return o.hand.length > 1 && cards.slice(1).some((c) => cardHasEff(c, 'attach'));
    case 'bEff': {
      const br = cards.filter((c) => c.user === 'breeder' && c.kind !== 'fld');
      if (v === '小さく攻撃する') return o.type === 'breeder' && (main.damage || 0) > 0;
      return br.some((c) => (CARD_TACTIC_BEFF[v] || []).some((t) => cardHasEff(c, t)));
    }
    case 'fieldCard': return main.kind === 'fld';
    // 「ダメージを足す」は減らす物(興奮のるつぼ)を、「大きいダメージを封じる」は小さい技だけを封じる物(必殺技の応酬)を出さない(2026-12-22 総点検166番)
    case 'fieldKind': return main.kind === 'fld' && (main.effects || []).some((e) => e.t === CARD_TACTIC_FIELD[v] && (v === 'ダメージを足す' ? e.n > 0 : v === '大きいダメージを封じる' ? e.min !== undefined : true));
    case 'attachKind': return o.hand.length > 1 && cards.slice(1).some((c) => (CARD_TACTIC_ATTACH[v] || []).some((t) => cardHasEff(c, t)));
    case 'spe': return o.type === 'attack' && main.kind === 'spe' && (CARD_TACTIC_SPE[v] || []).some((t) => cardHasEff(main, t));
    case 'chargeKind': return cards.some((c) => (CARD_TACTIC_CHARGE[v] || []).some((t) => cardHasEff(c, t)));
    case 'disrupt': return cards.some((c) => (CARD_TACTIC_DISRUPT[v] || []).some((t) => cardHasEff(c, t)));
    case 'charge': return cards.some((c) => ['charge', 'rage', 'nextTurnMult'].some((t) => cardHasEff(c, t)));
    default: return false;
  }
};
// 標的が決まっているとき、その手がその子に向いているか(全体攻撃・狙いの無い手は、標的の子が相手の場にいれば向いているとみる)
const cardTacticAimsAt = (st, o, foes) => {
  if (!foes) return true;
  const op = cardOther(st.active);
  if (o.target && o.target.p === op) return foes.includes(o.target.m);
  if (Array.isArray(o.split)) return foes.some((j) => (o.split[j] || 0) > 0);
  return !o.target;
};
// 行の行動を1つ見る。{ act } … その手 / null … この行は出せる手が無い(次の行へ)
//   ctx.mi … 数ならその子の手だけ(モンスターの枠)。null ならブリーダーの手(ブリーダーの枠)
//   ctx.skip … 攻撃させない子(立ち回り)/ ctx.noBreeder … この番はブリーダーのカードを出さない。どちらも、このあとの行と基本カードの型にも効く
const cardTacticRowAct = (db, st, policy, phase, row, aim, ctx) => {
  const act = cardTacticOf(row.a);
  const p = phase === 'guard' ? st.pending.defender : st.active;
  if (act.phase !== 'all' && act.phase !== phase) return null;
  const me = st.players[p];
  const usable = (o) => !(o.type === 'attack' && ctx.skip.has(o.mon)) && !(ctx.noBreeder && (o.type === 'breeder' || o.hand.some((i) => (cardOf(db, me.hand[i]) || {}).user === 'breeder')));
  const pickBest = (fits, floor = 0) => {
    const best = ctx.scored().find((x) => x.s > floor && usable(x.o) && fits(x.o) && cardTacticAimsAt(st, x.o, aim.foes));
    if (!best) return null;
    // MASTER の点で、出せるいちばん良い手より大きく損な手なら、この行は出さずに次の行・基本カードの型へ(2026-11-02 社長 イ)
    const top = ctx.scored().find((x) => usable(x.o));
    if (policy.gambitOnHabit && top && best.s < top.s - CARD_TACTIC_ROW_LOSS_MAX) return null;
    return { act: cardAiFillBind(db, st, best.o, policy) };
  };
  if (act.g === 'ace') {
    const aces = Array.isArray(policy.aces) ? policy.aces : [];
    if (!aces.length || phase !== 'attack') return null;
    return pickBest((o) => o.hand.some((i) => aces.includes(me.hand[i])));
  }
  if (phase === 'attack') {
    if (act.g === 'stop') return { act: { type: 'endAttacks' } };
    if (act.g === 'holdBreeder') { ctx.noBreeder = true; return null; }
    const mine = (o) => (ctx.mi === null ? o.type === 'breeder' || (cardOf(db, me.hand[o.hand[0]]) || {}).kind === 'fld' || o.hand.some((i) => (cardOf(db, me.hand[i]) || {}).user === 'breeder') : o.type === 'attack' && o.mon === ctx.mi);
    if (act.g === 'stance') {
      const mi = ctx.mi;
      const m = Number.isInteger(mi) ? me.mons[mi] : null;
      if (!m) return null;
      const alive = me.mons.filter((x) => !x.ko);
      const v = act.v;
      if (v === 'この子は攻撃しない') { ctx.skip.add(mi); return null; }
      if (v === 'ライフの少ない子は温存') { if (alive.length > 1 && m.life === Math.min(...alive.map((x) => x.life))) ctx.skip.add(mi); return null; }
      if (v === '攻撃は1回だけ') { if (m.attacks > 0) { ctx.skip.add(mi); return null; } return pickBest(mine); }
      if (v === 'ライフの多い子が先に') return m.life === Math.max(...alive.map((x) => x.life)) ? pickBest(mine) : null;
      if (v === '何回でも攻める') return pickBest(mine, -1); // 点数が少し低い手でも出す
      return pickBest(mine); // この子から攻める
    }
    return pickBest((o) => mine(o) && cardTacticAttackFits(db, st, act, o));
  }
  if (phase === 'guard') {
    const pd = st.pending;
    const tgt = pd.targets[pd.ti];
    if (aim.mine && !(tgt && tgt.p === p && aim.mine.includes(tgt.m))) return null; // 守る相手が決まっていて、狙われたのがその子でない
    const dmg = cardAiIncomingDamage(db, st);
    const target = tgt ? st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m] : null;
    const cardOfOpt = (o) => cardOf(db, me.hand[o.hand]) || {};
    if (act.g === 'noGuard') return { act: { type: 'pass' } };
    if (act.g === 'guardOver' && dmg < act.v) return { act: { type: 'pass' } };
    if (act.g === 'guardDie' && !(target && target.life <= dmg)) return { act: { type: 'pass' } };
    const only = act.g === 'guardFirst' ? (o) => (act.v === '回避' ? cardOfOpt(o).kind === 'dge' : act.v === '防御' ? cardOfOpt(o).kind === 'blk' : (CARD_TACTIC_GUARD_EFF[act.v] || []).some((t) => cardHasEff(cardOfOpt(o), t)))
      : act.g === 'cover' ? (o) => ['cover', 'shield', 'redirect'].some((t) => cardHasEff(cardOfOpt(o), t))
        : null;
    const g = cardAiChooseGuard(db, st, policy, () => 0, { force: true, only });
    return g.type !== 'pass' ? { act: g } : null;
  }
  if (phase === 'guts') {
    if (act.g === 'save') return { act: cardAiChooseGuts(db, st, { ...policy, habit: { ...(policy.habit || {}), saveGuts: Math.max(1.6, (policy.habit || {}).saveGuts || 1) } }) };
    if (act.g === 'gutsN') return { act: cardAiChooseGuts(db, st, policy, { count: act.v }) };
    if (act.g === 'keepGuard') return { act: cardAiChooseGuts(db, st, policy, { keepGuards: true }) };
    if (act.g === 'gutsOrder') {
      // 置く枚数はふつうのとおり。どの札から置くかだけを変える(重い札/使えない札から)
      const n = cardAiChooseGuts(db, st, policy).hand.length;
      const dead = (c) => !c || (c.user !== 'breeder' && !me.mons.some((m) => !m.ko && cardUsableBy(c, m)));
      const order = me.hand.map((no, i) => ({ i, c: cardOf(db, no) })).sort((x, y) => (act.v === '重い札' ? ((y.c || {}).guts || 0) - ((x.c || {}).guts || 0) : (dead(y.c) ? 1 : 0) - (dead(x.c) ? 1 : 0)) || x.i - y.i);
      return { act: { type: 'guts', hand: order.slice(0, n).map((x) => x.i) } };
    }
  }
  return null;
};

// 基本カードの細かいくせで、攻撃の手を選び直す(どの行にも当たらないとき)。くせが無ければ null(ふつうに打つ)
const cardTacticBaseAttack = (db, st, policy, knobs, ctx) => {
  const p = st.active, me = st.players[p], opp = st.players[cardOther(p)];
  const effs = (o) => o.hand.flatMap((i) => ((cardOf(db, me.hand[i]) || {}).effects || []).map((e) => e && e.t));
  const foes = opp.mons.map((m, j) => ({ m, j })).filter((x) => !x.m.ko);
  const lowest = foes.length ? foes.slice().sort((a, b) => a.m.life / a.m.max - b.m.life / b.m.max)[0].j : -1;
  const highest = foes.length ? foes.slice().sort((a, b) => b.m.life - a.m.life)[0].j : -1;
  const list = ctx.scored().filter((x) => {
    const o = x.o;
    if (o.type === 'attack' && ctx.skip.has(o.mon)) return false;
    if (ctx.noBreeder && (o.type === 'breeder' || o.hand.some((i) => (cardOf(db, me.hand[i]) || {}).user === 'breeder'))) return false;
    const e = effs(o);
    if (knobs.light && o.type === 'attack' && cardActionCost(db, st, p, me.hand, o.hand, o.mon) > 1) return false;
    if (knobs.safe && e.some((t) => /^selfDamage|^attachSelfIfHit$|^selfHurt$/.test(t)) && !cardAiWinsBy(db, st, o, p)) return false; // 当たれば勝ちの一撃は、堅実型でも打つ(2026-11-02 社長)
    if (knobs.noDraw && e.some((t) => ['draw', 'rush', 'deckToGuts', 'refresh', 'oppDraw'].includes(t))) return false;
    if (knobs.keepHand && me.hand.length - o.hand.length < knobs.keepHand) return false;
    if (knobs.areaMin2 && foes.length < 2 && e.includes('area')) return false;
    return true;
  }).map((x) => {
    const t = x.o.target && x.o.target.p !== p ? x.o.target.m : -1;
    return { ...x, s: x.s + (knobs.focus && t === lowest ? 1.5 : 0) + (knobs.spread && t === highest ? 1 : 0) };
  }).sort((a, b) => b.s - a.s);
  if (!list.length || list[0].s <= 0.3) return { act: { type: 'endAttacks' } };
  return { act: cardAiFillBind(db, st, list[0].o, policy) };
};

// 枠を順に見て、最初に当たった行の手を返す。{ act } … その手 / { policy } … 基本カードの型で、ふつうに打つ / null … 今のまま
//   攻撃の番: 左の子の枠 → 真ん中 → 右 → ブリーダーの枠 / 守るとき: 狙われた子の枠 / ガッツの番: ブリーダーの枠。どれにも当たらなければ基本カードの型
// どの戦術カードの行で決めたか(2026-10-31 社長「効いているかわからない」→ 対戦中に光らせる・記録に出す)。
//   画面(84)が cardAiChooseAction のすぐあとに cardTacticTakeWhy で取り出して空にする。打ち方(どの手を選ぶか)は何も変えない
//   { c: 条件カード, a: 行動カード, mi: モンスターの番号(ブリーダーの手は null), phase }
let cardTacticLastWhy = null;
const cardTacticTakeWhy = () => { const w = cardTacticLastWhy; cardTacticLastWhy = null; return w; };
const cardTacticDecide = (db, st, policy) => {
  cardTacticLastWhy = null;
  const frames = cardTacticNormalizeFrames(policy && policy.gambit);
  if (st.winner !== null) return null;
  const phase = st.pending ? 'guard' : st.phase === 'guts' ? 'guts' : st.phase === 'main' ? 'attack' : null;
  if (!phase) return null;
  if (policy.gambitRandom && cardTacticSmartLevel(frames) === 'random') return { act: cardTacticRandomAct(db, st, policy) };
  const p = phase === 'guard' ? st.pending.defender : st.active;
  const sameId = policy.gambitOnHabit ? policy.gambitHabitId || null : null;
  const habit = cardTacticHabitOf(frames.base, st, p, policy.gambitKeepMain || policy.gambitOnHabit ? policy.habit : null, policy.gambitWhen || null, !!policy.gambitOnHabit, sameId);
  const knobs = cardTacticKnobsOf(frames.base, st, p, !!policy.gambitKeepMain, sameId);
  const pol = habit ? { ...policy, habit } : policy;
  let scored = null;
  const ctx = { mi: null, skip: new Set(), noBreeder: false, scored: () => { if (!scored) scored = cardAiAttackScored(db, st, cardAiAttackChoices(db, st, pol), pol); return scored; } };
  const order = [];
  if (phase === 'attack') { [0, 1, 2].forEach((mi) => order.push({ rows: frames.mons[mi], mi })); order.push({ rows: frames.breeder, mi: null }); }
  if (phase === 'guard') { const t = st.pending.targets[st.pending.ti]; if (t && t.p === p) order.push({ rows: frames.mons[t.m] || [], mi: t.m }); }
  if (phase === 'guts') order.push({ rows: frames.breeder, mi: null });
  // GRAND MASTER 以上(先読みつき)は、攻めるときに先読みを先に。当たった行の手は「強く勧める手」として先読みの候補に足して比べる(2026-11-03 社長 D)
  const searchFirst = phase === 'attack' && !!policy.search;
  let hint = null, hintWhy = null;
  for (const fr of order) {
    if (hint) break;
    if (phase === 'attack' && fr.mi !== null && st.players[p].mons[fr.mi] && st.players[p].mons[fr.mi].ko) continue;
    for (const row of fr.rows) {
      if (!row.on) continue;
      const aim = cardTacticCond(db, st, p, cardTacticOf(row.c), row, { mi: fr.mi, phase });
      if (!aim) continue;
      ctx.mi = fr.mi;
      const got = cardTacticRowAct(db, st, pol, phase, row, aim, ctx);
      if (got && searchFirst) { hint = got.act; hintWhy = { c: row.c, a: row.a, mi: fr.mi, phase }; break; }
      if (got) { cardTacticLastWhy = { c: row.c, a: row.a, mi: fr.mi, phase }; return got; }
    }
  }
  if (searchFirst) {
    if (!hint && (ctx.skip.size || ctx.noBreeder || ['light', 'safe', 'noDraw', 'keepHand', 'focus', 'spread', 'areaMin2'].some((k) => knobs[k]))) { const b = cardTacticBaseAttack(db, st, pol, knobs, ctx); hint = b && b.act; }
    return { policy: { ...pol, searchHint: hint || null, searchHintWhy: hintWhy, searchSkip: [...ctx.skip], searchNoBreeder: ctx.noBreeder } };
  }
  // どの行にも当たらない: 基本カードの型で打つ(細かいくせ・立ち回りで外した子・温存したブリーダーのカードも守る)
  if (phase === 'attack' && (ctx.skip.size || ctx.noBreeder || ['light', 'safe', 'noDraw', 'keepHand', 'focus', 'spread', 'areaMin2'].some((k) => knobs[k]))) return cardTacticBaseAttack(db, st, pol, knobs, ctx);
  if (phase === 'guard') {
    const pd = st.pending, tgt = pd.targets[pd.ti];
    const target = tgt ? st.players[tgt.p].mons[pd.cover !== null && pd.cover !== undefined ? pd.cover : tgt.m] : null;
    const dies = !!target && target.life <= cardAiIncomingDamage(db, st);
    if (knobs.noGuardUnlessFinish && !dies) return { act: { type: 'pass' } };
    if (knobs.guardDieOnly) { if (!dies) return { act: { type: 'pass' } }; const g = cardAiChooseGuard(db, st, pol, () => 0, { force: true }); return { act: g }; }
    if (knobs.guardAll) { const g = cardAiChooseGuard(db, st, pol, () => 0, { force: true, only: knobs.light ? (o) => ((cardOf(db, st.players[p].hand[o.hand]) || {}).guts || 0) <= 1 : null }); if (g.type !== 'pass') return { act: g }; }
    if (knobs.light) { const g = cardAiChooseGuard(db, st, pol, () => 0.5, { only: (o) => ((cardOf(db, st.players[p].hand[o.hand]) || {}).guts || 0) <= 1 }); return { act: g }; }
  }
  if (phase === 'guts' && knobs.keepHand) {
    const g = cardAiChooseGuts(db, st, pol);
    const room = Math.max(0, st.players[p].hand.length - knobs.keepHand);
    return { act: { ...g, hand: g.hand.slice(0, room) } };
  }
  return habit ? { policy: pol } : null;
};

// ---- 助手と対戦の基本カード(2026-10-29 社長: EASY〜HARD は1枚・EXPERT は2枚・MASTER は3枚。枚数が増えるほど型が混ざって賢くなる) ----
//   メインはその助手の今の型(くせは今の値と強さごとの調整のまま。cardAiPolicy の gambitKeepMain)。2枚目・3枚目はツナグ案を、勝率を測って決めた
//   EASY〜HARD は1枚(=今の型だけ)なので、今の打ち方のまま(gambit を持たせない)
const CARD_AI_TACTIC_BASE = Object.freeze({
  mua: ['tAttack', 'tFinish', 'tBig'],
  momosuke: ['tDisrupt', 'tJam', 'tCalm'],
  kiki: ['tSave', 'tBig', 'tSteady'],
  kyuko: ['tBalance', 'tCalm', 'tFinish'],
  dra: ['tGuard', 'tSteady', 'tMill'],
  atsu: ['tFlex', 'tArea', 'tSteady'],
  sorashido: ['tMill', 'tDisrupt', 'tGuard'],
  erubin: ['tBalance', 'tSteady', 'tFinish'],   // 落ち着いて守りを残し、弱った子を仕留める(2026-11-05)
});
const CARD_AI_TACTIC_COUNT = Object.freeze({ expert: 2, master: 3 });
// 2枚目・3枚目が丸ごと効く場面(2026-10-29 社長 案B「型が混ざったことが、遊ぶ人に分かる程度に」)。ほかの場面では3分の1
const CARD_AI_TACTIC_WHEN = Object.freeze({
  mua: [null, 'foeLow', 'gutsFull'],         // 弱った子がいれば仕留め・ガッツが多ければ大技
  momosuke: [null, 'lowLife', 'ahead'],      // 押されたら崩しながら守る・勝っていたら慎重に
  kiki: [null, 'gutsFull', null],            // ガッツが多ければ大技(堅実型は3分の1のまま。押されたときに丸ごと効かせると MASTER 42→39%)
  kyuko: [null, 'behind', 'foeLow'],         // 負けていたら慎重に・弱った子がいれば仕留め
  dra: [null, 'lowLife', 'foeDeckLow'],      // 押されたら堅く・相手の山札が減ったら持久戦
  atsu: [null, 'foeFull', 'lowLife'],        // 相手が3体そろっていれば全体・押されたら堅く
  sorashido: [null, 'foeHandFull', 'lowLife'], // 相手の手札が多ければ崩す・押されたら守る
  erubin: [null, 'lowLife', 'foeLow'],          // 押されたら堅く・弱った子がいれば仕留め
});
const cardAiTacticWhenHit = (name, st, p) => {
  const me = st.players[p], op = st.players[cardOther(p)];
  const alive = (pl) => pl.mons.filter((m) => !m.ko);
  const life = (pl) => alive(pl).reduce((a, m) => a + Math.max(0, m.life), 0), max = (pl) => pl.mons.reduce((a, m) => a + m.max, 0);
  const kos = (pl) => pl.mons.filter((m) => m.ko).length;
  if (name === 'foeLow') return alive(op).some((m) => m.life * 10 <= m.max * 3);
  if (name === 'gutsFull') return me.guts.length >= 5;
  if (name === 'lowLife') return life(me) * 2 <= max(me);
  if (name === 'ahead') return kos(op) > kos(me);
  if (name === 'behind') return kos(me) > kos(op);
  if (name === 'foeDeckLow') return op.deck.length <= 15;
  if (name === 'foeFull') return alive(op).length >= 3;
  if (name === 'foeHandFull') return op.hand.length >= 4;
  return false;
};
// 2枚目・3枚目の型を、はっきり見える手にする行(3体の枠どれにも入れる。EXPERT は2枚目の行・MASTER は3枚目の行も)。
//   行は上から見て、当たったら(その手が出せれば)その手を出す。出せなければ、ふだんの打ち方
const CARD_AI_TACTIC_ROWS = Object.freeze({
  mua: [[{ c: 'myGuts.5', a: 'cost.大技(4以上)' }], [{ c: 'foeAlive.1', a: 'cost.大技(4以上)' }]],
  momosuke: [[{ c: 'foeHandGe.4', a: 'disrupt.手札を捨てさせる' }], [{ c: 'incomingKo', a: 'guard' }]],
  kiki: [[{ c: 'myGuts.7', a: 'cost.大技(4以上)' }], [{ c: 'incomingKo', a: 'guard' }]],
  kyuko: [[{ c: 'koDiff.負け', a: 'guard' }], [{ c: 'ko', a: 'atk' }]],
  dra: [[{ c: 'incoming.3', a: 'guard' }], [{ c: 'foeDeck.5', a: 'disrupt.山札を削る' }]],
  atsu: [[{ c: 'foeAlive.3', a: 'reach.全体攻撃' }], [{ c: 'myLife.50', a: 'guard' }]],
  sorashido: [[{ c: 'foeDeck.20', a: 'disrupt.山札を削る' }], [{ c: 'incoming.5', a: 'guard' }]],
  erubin: [[{ c: 'incomingKo', a: 'guard' }], [{ c: 'ko', a: 'atk' }]],
});
const cardAiTacticGambit = (who, levelId) => {
  const n = CARD_AI_TACTIC_COUNT[levelId];
  const list = CARD_AI_TACTIC_BASE[who];
  if (!n || !list) return null;
  const rows = (CARD_AI_TACTIC_ROWS[who] || []).slice(0, n - 1).flat().map((r) => ({ ...r, on: true }));
  return { base: [0, 1, 2].map((i) => (i < n ? list[i] || null : null)), breeder: [], mons: [rows, rows, rows] };
};

