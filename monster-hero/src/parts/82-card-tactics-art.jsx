// ===== 戦術カードのアイコンの対応表 =====
// tools/card/tactic-art/icons.js から作っている(手で直さない)。作り直し: node tools/card/tactic-art/make.js
//   部品は、1つの絵(10×8)に並べた順。絵の場所は、画像が入っている時だけここへ書かれる(無い絵を読みに行かない)
//   組み合わせ: [主役, 印(^ 上 / v 下 / ! 禁止), 数, 小さく添える部品, だれの(me 自分 / foe 相手 / self このモンスター)]
const CARD_TACTIC_ICON_PARTS = Object.freeze(['sword','shield','heart','flame','hand','deck','card','discard','hammer','meteor','boots','fist','orb','prism','crown','halo','chain','up','down','ban','me','foe','ring','target','hourglass','whistle','land','wing','drop','gem1','gem2','paw','pawn','swirl','dagger','axe','eye','breakshield','armor','mirror','halfshield','fang','boomerang','clasp','leaf','feather','cocoon','ghost','barrier','moon','lock','impact','scales','sunmoon','dawn','dusk','vane','split','sheath','rage','shuffle','poison','lid','fuse','gift','palm','stone','trophy','badcrown','spear','net','ace','throw','bonfire','stopclock']);
const CARD_TACTIC_ICON_READY = true; // ぽっけのアイコンが全部そろって、画像が入っているか
const CARD_TACTIC_ICON_SHEET = 'images/card-tactics/icons.webp'; // 一覧用の1つの絵
const CARD_TACTIC_ICON_BIG = Object.freeze({
  sword: 'images/card-tactics/l/sword.webp',
  shield: 'images/card-tactics/l/shield.webp',
  heart: 'images/card-tactics/l/heart.webp',
  flame: 'images/card-tactics/l/flame.webp',
  hand: 'images/card-tactics/l/hand.webp',
  deck: 'images/card-tactics/l/deck.webp',
  card: 'images/card-tactics/l/card.webp',
  discard: 'images/card-tactics/l/discard.webp',
  hammer: 'images/card-tactics/l/hammer.webp',
  meteor: 'images/card-tactics/l/meteor.webp',
  boots: 'images/card-tactics/l/boots.webp',
  fist: 'images/card-tactics/l/fist.webp',
  orb: 'images/card-tactics/l/orb.webp',
  prism: 'images/card-tactics/l/prism.webp',
  crown: 'images/card-tactics/l/crown.webp',
  halo: 'images/card-tactics/l/halo.webp',
  chain: 'images/card-tactics/l/chain.webp',
  up: 'images/card-tactics/l/up.webp',
  down: 'images/card-tactics/l/down.webp',
  ban: 'images/card-tactics/l/ban.webp',
  me: 'images/card-tactics/l/me.webp',
  foe: 'images/card-tactics/l/foe.webp',
  ring: 'images/card-tactics/l/ring.webp',
  target: 'images/card-tactics/l/target.webp',
  hourglass: 'images/card-tactics/l/hourglass.webp',
  whistle: 'images/card-tactics/l/whistle.webp',
  land: 'images/card-tactics/l/land.webp',
  wing: 'images/card-tactics/l/wing.webp',
  drop: 'images/card-tactics/l/drop.webp',
  gem1: 'images/card-tactics/l/gem1.webp',
  gem2: 'images/card-tactics/l/gem2.webp',
  paw: 'images/card-tactics/l/paw.webp',
  pawn: 'images/card-tactics/l/pawn.webp',
  swirl: 'images/card-tactics/l/swirl.webp',
  dagger: 'images/card-tactics/l/dagger.webp',
  axe: 'images/card-tactics/l/axe.webp',
  eye: 'images/card-tactics/l/eye.webp',
  breakshield: 'images/card-tactics/l/breakshield.webp',
  armor: 'images/card-tactics/l/armor.webp',
  mirror: 'images/card-tactics/l/mirror.webp',
  halfshield: 'images/card-tactics/l/halfshield.webp',
  fang: 'images/card-tactics/l/fang.webp',
  boomerang: 'images/card-tactics/l/boomerang.webp',
  clasp: 'images/card-tactics/l/clasp.webp',
  leaf: 'images/card-tactics/l/leaf.webp',
  feather: 'images/card-tactics/l/feather.webp',
  cocoon: 'images/card-tactics/l/cocoon.webp',
  ghost: 'images/card-tactics/l/ghost.webp',
  barrier: 'images/card-tactics/l/barrier.webp',
  moon: 'images/card-tactics/l/moon.webp',
  lock: 'images/card-tactics/l/lock.webp',
  impact: 'images/card-tactics/l/impact.webp',
  scales: 'images/card-tactics/l/scales.webp',
  sunmoon: 'images/card-tactics/l/sunmoon.webp',
  dawn: 'images/card-tactics/l/dawn.webp',
  dusk: 'images/card-tactics/l/dusk.webp',
  vane: 'images/card-tactics/l/vane.webp',
  split: 'images/card-tactics/l/split.webp',
  sheath: 'images/card-tactics/l/sheath.webp',
  rage: 'images/card-tactics/l/rage.webp',
  shuffle: 'images/card-tactics/l/shuffle.webp',
  poison: 'images/card-tactics/l/poison.webp',
  lid: 'images/card-tactics/l/lid.webp',
  fuse: 'images/card-tactics/l/fuse.webp',
  gift: 'images/card-tactics/l/gift.webp',
  palm: 'images/card-tactics/l/palm.webp',
  stone: 'images/card-tactics/l/stone.webp',
  trophy: 'images/card-tactics/l/trophy.webp',
  spear: 'images/card-tactics/l/spear.webp',
  net: 'images/card-tactics/l/net.webp',
  ace: 'images/card-tactics/l/ace.webp',
  throw: 'images/card-tactics/l/throw.webp',
  bonfire: 'images/card-tactics/l/bonfire.webp',
  stopclock: 'images/card-tactics/l/stopclock.webp',
}); // 大きく見せる時の、部品ごとの絵
const CARD_TACTIC_ICONS = Object.freeze({
  'any': ['sunmoon','',1,'',''], // いつでも
  'ko': ['halo','',1,'sword','foe'], // 倒せる相手
  'lowest': ['heart','v',1,'','foe'], // ライフが1番少ない相手
  'highest': ['heart','^',1,'','foe'], // ライフが1番多い相手
  'strongest': ['sword','^',1,'','foe'], // 攻撃が1番強い相手
  'attacker': ['sword','',1,'','foe'], // 前に攻撃してきた相手
  'leader': ['crown','',1,'','foe'], // 相手のリーダー
  'type.地上': ['land','',1,'','foe'], // 地上の相手
  'type.空中': ['wing','',1,'','foe'], // 空中の相手
  'type.水中': ['drop','',1,'','foe'], // 水中の相手
  'blood.純血': ['gem1','',1,'','foe'], // 純血の相手
  'blood.混血': ['gem2','',1,'','foe'], // 混血の相手
  'species': ['paw','',1,'','foe'], // 決めた種族の相手
  'foeStun': ['chain','',1,'','foe'], // 攻撃できない相手
  'foeCharge': ['swirl','',1,'','foe'], // 溜めている相手
  'foeAir': ['wing','^',1,'','foe'], // 空中に上がった相手
  'foeLife': ['heart','',1,'','foe'], // 相手のライフ
  'myLife': ['heart','',1,'','me'], // 味方のライフ
  'selfLife': ['heart','',1,'','self'], // このモンスターのライフ
  'myGuts': ['flame','^',1,'','me'], // 自分のガッツが多い
  'myGutsLe': ['flame','v',1,'','me'], // 自分のガッツが少ない
  'foeGutsGe': ['flame','^',1,'','foe'], // 相手のガッツが多い
  'foeGutsLe': ['flame','v',1,'','foe'], // 相手のガッツが少ない
  'myHand': ['hand','^',1,'','me'], // 自分の手札が多い
  'myHandLe': ['hand','v',1,'','me'], // 自分の手札が少ない
  'foeHandGe': ['hand','^',1,'','foe'], // 相手の手札が多い
  'foeHandLe': ['hand','v',1,'','foe'], // 相手の手札が少ない
  'myDeck': ['deck','v',1,'','me'], // 自分の山札が少ない
  'foeDeck': ['deck','v',1,'','foe'], // 相手の山札が少ない
  'myDiscard': ['discard','^',1,'','me'], // 捨て札がたまった
  'guardN': ['hand','',1,'shield','me'], // 守りのカードが手にある(枚数)
  'guardKind.防御': ['hand','',1,'armor','me'], // 防御のカードが手にある
  'guardKind.回避': ['hand','',1,'boots','me'], // 回避のカードが手にある
  'bigInHand': ['hand','',1,'hammer','me'], // 大技が手にある
  'areaInHand': ['hand','',1,'meteor','me'], // 全体攻撃が手にある
  'breederInHand': ['hand','',1,'whistle','me'], // ブリーダーのカードが手にある
  'breederN': ['whistle','',2,'','me'], // ブリーダーのカードが2枚以上
  'breederUnused': ['whistle','',1,'hourglass','me'], // まだブリーダーのカードを出していない
  'turnLe': ['dawn','',1,'',''], // 初めのうち
  'turnGe': ['dusk','',1,'',''], // 終わりのほう
  'myAlive.1': ['pawn','',1,'','me'], // 味方が残り1体
  'myAlive.2': ['pawn','',2,'','me'], // 味方が残り2体
  'myAlive.3': ['pawn','',3,'','me'], // 味方が残り3体
  'foeAlive.1': ['pawn','',1,'','foe'], // 相手が残り1体
  'foeAlive.2': ['pawn','',2,'','foe'], // 相手が残り2体
  'foeAlive.3': ['pawn','',3,'','foe'], // 相手が残り3体
  'koDiff.勝っ': ['trophy','',1,'',''], // 勝っている
  'koDiff.負け': ['trophy','!',1,'',''], // 負けている
  'myStun': ['chain','',1,'','me'], // 攻撃できない味方
  'myKo': ['halo','',1,'','me'], // 倒れた味方
  'field.自分の': ['ring','',1,'','me'], // 自分の全体カードがある
  'field.相手の': ['ring','',1,'','foe'], // 相手の全体カードがある
  'noField': ['ring','!',1,'',''], // 全体カードが無い
  'foeBig': ['hammer','^',1,'','foe'], // 相手の大技が来そう
  'selfFresh': ['sheath','',1,'','self'], // まだ攻撃していない
  'selfType.地上': ['land','',1,'','self'], // いま地上
  'selfType.空中': ['wing','',1,'','self'], // いま空中
  'selfType.水中': ['drop','',1,'','self'], // いま水中
  'selfStun': ['chain','',1,'','self'], // このモンスターが攻撃できない
  'selfAdv': ['target','^',1,'','self'], // 得意な相手
  'incoming': ['impact','',1,'','me'], // ダメージを受けるとき
  'incomingKo': ['impact','',1,'halo','me'], // 受けると倒れる
  'incomingArea': ['meteor','',1,'','me'], // 全体攻撃を受けた
  'tBalance': ['scales','',1,'',''], // バランス型
  'tAttack': ['sword','^',1,'',''], // 攻め型
  'tGuard': ['shield','^',1,'',''], // 守り型
  'tSave': ['flame','^',1,'',''], // 溜め型
  'tDisrupt': ['hammer','',1,'discard',''], // 崩し型
  'tBig': ['hammer','^',1,'',''], // 大技型
  'tArea': ['meteor','^',1,'',''], // 全体型
  'tFinish': ['target','',1,'sword',''], // 仕留め型
  'tRush': ['boots','',1,'dagger',''], // 速攻型
  'tSteady': ['shield','',1,'flame',''], // 堅実型
  'tJam': ['shield','',1,'discard',''], // かく乱守り型
  'tCalm': ['scales','v',1,'',''], // 慎重型
  'tFlex': ['vane','',1,'',''], // 臨機応変型
  'tMill': ['hourglass','',1,'deck',''], // 持久型
  'tReckless': ['sword','',1,'breakshield',''], // 捨て身型
  'tHand': ['hand','',1,'lock',''], // 手札を残す型
  'tDeck': ['deck','',1,'lock',''], // 山札節約型
  'tFocus': ['target','',1,'eye',''], // 一点集中型
  'tSpread': ['split','',1,'',''], // 分散型
  'tComeback': ['feather','^',1,'',''], // 逆転型
  'atk': ['sword','',1,'crown',''], // 1番得な攻撃
  'kind.ちから': ['fist','',1,'',''], // ちからの技
  'kind.かしこさ': ['orb','',1,'',''], // かしこさの技
  'kind.特殊': ['prism','',1,'',''], // 特殊の技
  'cost.軽い技(ガッツ0〜1)': ['dagger','',1,'flame',''], // 軽い技
  'cost.中くらいの技(2〜3)': ['axe','',1,'flame',''], // 中くらいの技
  'cost.大技(4以上)': ['hammer','',1,'flame',''], // 大技
  'reach.全体攻撃': ['meteor','',1,'',''], // 全体攻撃
  'reach.単体攻撃': ['target','',1,'',''], // 1体だけに攻撃
  'eff.回避されない': ['eye','',1,'sword',''], // 回避されない技
  'eff.攻撃できなくする': ['chain','',1,'sword',''], // 攻撃できなくする技
  'eff.ガッツを減らす': ['flame','v',1,'sword',''], // ガッツを減らす技
  'eff.吸い取る': ['fang','',1,'',''], // 吸い取る技
  'eff.2回攻撃': ['sword','',2,'',''], // 2回攻撃の技
  'eff.防御で減らない': ['spear','',1,'breakshield',''], // 防御で減らない技
  'eff.回避されても半分': ['boots','',1,'impact',''], // 回避されても半分の技
  'eff.種族に強い': ['paw','',1,'sword',''], // 種族に強い技
  'eff.ダメージを割り振る': ['split','',1,'sword',''], // ダメージを割り振る技
  'eff.2枚同時': ['card','',2,'',''], // 2枚同時の技
  'eff.手札に戻る': ['boomerang','',1,'',''], // 手札に戻る技
  'eff.カード投げ': ['throw','',1,'',''], // カードを投げる技
  'attach': ['clasp','',1,'card',''], // 付けるカード
  'attachKind.ダメージを上げる': ['clasp','',1,'sword',''], // 付ける: ダメージを上げる
  'attachKind.回避させない': ['net','',1,'',''], // 付ける: 回避させない
  'attachKind.ガッツを軽くする': ['clasp','',1,'flame',''], // 付ける: ガッツを軽くする
  'spe.味方を回復': ['leaf','',1,'prism',''], // 特殊技で回復
  'spe.引く': ['card','',1,'prism',''], // 特殊技で引く
  'spe.空中になる': ['wing','',1,'prism',''], // 特殊技で空中へ
  'spe.安全になる': ['barrier','',1,'',''], // 特殊技で安全に
  'spe.まゆと羽化': ['cocoon','',1,'',''], // まゆと羽化
  'spe.のりうつる': ['ghost','',1,'',''], // のりうつる
  'stance.この子から攻める': ['sword','',1,'dawn',''], // このモンスターから攻める
  'stance.この子は攻撃しない': ['sword','!',1,'',''], // このモンスターは攻撃しない
  'stance.ライフの多い子が先に': ['heart','^',1,'sword',''], // 元気な子が先に
  'stance.ライフの少ない子は温存': ['moon','',1,'heart',''], // 弱った子は休む
  'stance.攻撃は1回だけ': ['sheath','',1,'',''], // 攻撃は1回だけ
  'stance.何回でも攻める': ['sword','',3,'',''], // 何回でも攻める
  'disrupt.手札を捨てさせる': ['hand','!',1,'','foe'], // 相手の手札を捨てさせる
  'disrupt.山札を削る': ['deck','!',1,'','foe'], // 相手の山札を減らす
  'disrupt.ガッツを減らす': ['flame','!',1,'','foe'], // 相手のガッツを減らす
  'disrupt.番を飛ばす': ['stopclock','',1,'','foe'], // 相手のターンを飛ばす
  'guard': ['shield','',1,'',''], // 守る
  'guardFirst.回避': ['boots','',1,'',''], // 回避で守る
  'guardFirst.防御': ['armor','',1,'',''], // 防御で守る
  'guardFirst.はね返す守り': ['mirror','',1,'',''], // はね返して守る
  'guardFirst.半分にする守り': ['halfshield','',1,'',''], // 半分にして守る
  'guardOver': ['shield','',1,'impact',''], // 大きい攻撃だけ守る
  'guardDie': ['shield','',1,'halo',''], // 倒れるときだけ守る
  'cover': ['shield','',1,'pawn',''], // 味方をかばう
  'noGuard': ['shield','!',1,'',''], // 守らない
  'charge': ['swirl','',1,'',''], // 溜め技
  'chargeKind.怒り': ['rage','',1,'',''], // 怒り
  'chargeKind.次の番の技を倍': ['swirl','',1,'hourglass',''], // 次のターンに倍
  'bEff.回復する': ['leaf','',1,'',''], // 味方を回復する
  'bEff.倒れた子を戻す': ['feather','',1,'heart',''], // 倒れた子を戻す
  'bEff.攻撃できないを消す': ['chain','!',1,'',''], // 攻撃できないを消す
  'bEff.相手を攻撃できなくする': ['chain','',1,'target',''], // 相手を攻撃できなくする
  'bEff.相手のガッツを減らす': ['flame','v',1,'target',''], // 相手のガッツを減らす
  'bEff.両方のガッツを0にする': ['flame','!',1,'',''], // 両方のガッツを0に
  'bEff.山札からガッツへ': ['deck','',1,'flame',''], // 山札からガッツへ
  'bEff.カードを引く': ['deck','',1,'card',''], // カードを引く
  'bEff.捨て札から拾う': ['discard','',1,'card',''], // 捨て札から拾う
  'bEff.手札を引き直す': ['shuffle','',1,'hand',''], // 手札を引き直す
  'bEff.もう1回攻撃させる': ['shuffle','',1,'sword',''], // もう1回攻撃させる
  'bEff.合体する': ['fuse','',1,'',''], // 合体
  'bEff.付ける札をただにする': ['gift','',1,'clasp',''], // 付けるカードをただに
  'bEff.守りを名指しで封じる': ['breakshield','',1,'target',''], // 守りを封じる
  'bEff.捨て札を山札に戻す': ['shuffle','',1,'deck',''], // 捨て札を山札に戻す
  'bEff.小さく攻撃する': ['stone','',1,'',''], // 小さく攻撃する
  'save': ['flame','',3,'',''], // ガッツを多めにためる
  'gutsN': ['bonfire','',1,'card',''], // 決めた枚数だけガッツに
  'keepGuard': ['shield','',1,'lock',''], // 守りのカードを残す
  'gutsOrder.重い札': ['bonfire','',1,'hammer',''], // 重いカードからガッツに
  'gutsOrder.使えない札': ['bonfire','',1,'discard',''], // 使えないカードからガッツに
  'stop': ['palm','',1,'',''], // 攻撃をやめる
  'ace': ['ace','',1,'',''], // 切り札
  'holdBreeder': ['whistle','!',1,'',''], // ブリーダーのカードを出さない
  'fieldCard': ['ring','',1,'',''], // 全体カードを出す
  'fieldKind.ダメージを足す': ['ring','',1,'sword',''], // 場: ダメージを足す
  'fieldKind.払うガッツを変える': ['ring','',1,'scales',''], // 場: 払うガッツを変える
  'fieldKind.大きいダメージを封じる': ['ring','',1,'barrier',''], // 場: 大きいダメージを封じる
  'fieldKind.山札を削る': ['ring','',1,'deck',''], // 場: 山札を削る
  'fieldKind.純血のプライド': ['ring','',1,'gem1',''], // 場: 純血のプライド
  'fieldKind.技の種類を封じる': ['ring','',1,'chain',''], // 場: 技の種類を封じる
  'fieldKind.持ちょうを変える': ['ring','',1,'wing',''], // 場: 特徴を変える
  'fieldKind.じわじわ減らす': ['ring','',1,'poison',''], // 場: じわじわ減らす
  'fieldKind.ガッツの上限': ['ring','',1,'lid',''], // 場: ガッツの上限
  'fieldKind.出すと引く': ['ring','',1,'card',''], // 場: 出すと引く
});
// デッキ登録の「戦い方」のアイコン。同じ意味の基本カードと同じ絵
const CARD_TACTIC_STYLE_ICONS = Object.freeze({
  attack: ['sword','^',1,'',''], // 攻め型
  guard: ['shield','^',1,'',''], // 守り型
  save: ['flame','^',1,'',''], // 溜め型
  disrupt: ['hammer','',1,'discard',''], // 崩し型
  custom: ['card','',1,'dagger',''], // 自分で細かく決める
});
const cardTacticIconOf = (card) => (card ? CARD_TACTIC_ICONS[card.id] || CARD_TACTIC_ICONS[card.g] || null : null);
