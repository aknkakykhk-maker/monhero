'use strict';
// 戦術カードのアイコン(正本)。2026-12-22 社長「生成絵じゃなくて戦術にあったアイコンみたいな感じでいいんじゃない？それをポッケに作らせたら？」
// ぽっけに描いてもらうのは部品75個(5×5の画像3枚)。246枚の意味は、部品の組み合わせで作る。
// 一覧・頼み文・ゲーム側の対応表は、全部ここから作る(make.js)。
//
// 部品: [id, 名前, 何を描くか]。並び順 = 画像の中の並び順(左上から右へ、25個ずつ)
const PARTS = [
  // ---- 1枚目: いちばんよく使う25個 ----
  ['sword', '剣', '幅の広い鋼の剣。金のつば、赤い宝石の柄。右上へ向けて斜め'],
  ['shield', '盾', '青い鋼の盾。金の縁と、真ん中に金のびょう。正面'],
  ['heart', 'ハート', '赤い宝石のハート。金の縁'],
  ['flame', '炎の玉', '金色に燃える丸い炎の玉。中が白く明るい'],
  ['hand', '手札', '裏向きのカード3枚を扇に広げた物。人の手は描かない'],
  ['deck', '山札', '裏向きのカードをきちんと積んだ厚い山。ななめ上から'],
  ['card', 'カード1枚', '白く光るカード1枚。表は光だけ。金の縁'],
  ['discard', '捨て札', '裏向きのカードがばらばらに散らばって重なった小山'],
  ['hammer', '大きな槌', 'とても大きな石の槌。金の帯。重そうに'],
  ['meteor', '降る光の矢', '3本の赤い光の矢が、右上から左下へ並んで降る'],
  ['boots', '羽の靴', '緑の革のブーツ1足分の片方。かかとに白い羽'],
  ['fist', 'こぶし', '赤い鋼のこて(手甲)を握ったこぶし。正面へ突き出す'],
  ['orb', '水晶玉', '青い水晶玉。金の台座。中に小さな光'],
  ['prism', 'ふしぎな結晶', '紫の八面体の結晶。まわりに金の輪'],
  ['crown', '王冠', '金の王冠。赤い宝石3つ'],
  ['halo', '倒れた印', '灰色の割れた石の墓標のかけら。上に白い光の輪。こわくしない'],
  ['chain', '鎖', '太い鉄の鎖が輪になり、真ん中に南京錠'],
  ['up', '上向きの矢印', '緑の宝石の太い矢印。真上向き。金の縁'],
  ['down', '下向きの矢印', '紫の宝石の太い矢印。真下向き。金の縁'],
  ['ban', '禁止の輪', '赤い鋼の輪に斜めの棒1本。輪の中は透明(ほかのアイコンの角に重ねて使う)'],
  ['me', '自分の印', '青い小旗。金のさお。旗は無地'],
  ['foe', '相手の印', '赤い鉄のかぶと。左右に大きな角。目の所は暗い'],
  ['ring', '光の輪', '床に広がる大きな金色の光の輪。ななめ上から見ただ円。紋や字は描かない'],
  ['target', '的', '赤と白の丸い的。金の縁'],
  ['hourglass', '砂時計', '金の枠の砂時計。青い砂'],
  // ---- 2枚目 ----
  ['whistle', '笛', '金の笛。青いひも'],
  ['land', '岩山', '茶色い岩山。下に緑の草'],
  ['wing', '翼', '白い翼1枚。根元に金の留め具'],
  ['drop', 'しずく', '青い水のしずく。下に小さな波'],
  ['gem1', '1色の宝石', '赤い1色の六角の宝石。金の縁'],
  ['gem2', '2色の宝石', '左が赤、右が青の2色に分かれた六角の宝石。金の縁'],
  ['paw', '足あと', '金色のけものの足あと1つ'],
  ['pawn', 'こま', '石のこま1つ。頭が丸い、すごろくのこまの形。金の帯'],
  ['swirl', '力の渦', '赤い力の渦。真ん中が白く光る'],
  ['dagger', '短剣', '小さく細い銀の短剣。右上へ向けて斜め'],
  ['axe', '斧', '片刃の鋼の斧。右上へ向けて斜め'],
  ['eye', '目', '金の縁の、青い宝石の目。まつ毛は無し'],
  ['breakshield', '割れた盾', '青い盾が真ん中から2つに割れ、かけらが飛ぶ'],
  ['armor', 'よろい', '青い鋼の胸当て。金の縁'],
  ['mirror', '鏡の盾', '銀色に光る丸い鏡の盾。光が1本はね返る'],
  ['halfshield', '半分の盾', '左半分は青い盾、右半分は透けた輪郭だけの盾'],
  ['fang', 'きば', '白いきば2本。先から赤いしずくの宝石'],
  ['boomerang', 'ブーメラン', '木と金のブーメラン。もどってくる光の弧'],
  ['clasp', '留め具', '金の留め金(クリップ)。青い宝石つき'],
  ['leaf', '薬草', '緑に光る薬草の葉2枚'],
  ['feather', '不死鳥の羽', '赤から金へ変わる燃える羽1枚'],
  ['cocoon', 'まゆ', '白い糸のまゆ。割れ目から虹色の光'],
  ['ghost', 'たましい', '青白い炎のようなたましい。顔は描かない'],
  ['barrier', '結界', '水色の透明な丸い結界。表面に六角の模様'],
  ['moon', '月', '黄色い三日月。小さな星1つ'],
  // ---- 3枚目 ----
  ['lock', '錠前', '金の錠前。閉じている'],
  ['impact', '衝撃', '黄と赤のぎざぎざの衝撃の星'],
  ['scales', 'てんびん', '金のてんびん。左右がつり合っている'],
  ['sunmoon', '日と月', '左半分が太陽、右半分が三日月の円い飾り'],
  ['dawn', '日の出', '地平線から昇る太陽。空は明るい金色。丸い飾りの中に'],
  ['dusk', '日の入り', '山へ沈む赤い太陽。空は紫。丸い飾りの中に'],
  ['vane', '風見', '金の風見の矢が4方向へ向く台。鳥は付けない'],
  ['split', '3つに分かれる矢', '1本の橙の矢印が、途中で3本に分かれる'],
  ['sheath', 'さやの剣', '茶色い革のさやにおさまった剣。金の金具'],
  ['rage', '怒り', '赤く燃える怒りの角笛。口から炎'],
  ['shuffle', '回る矢印', '水色の太い矢印2本が輪になって回る'],
  ['poison', '毒のびん', '紫の毒が入った丸いびん。泡'],
  ['lid', '重いふた', '厚い鉄の丸いふた。上に取っ手'],
  ['fuse', '合わさる2つの玉', '赤い玉と青い玉が渦になって重なり、真ん中が白く光る'],
  ['gift', '贈り物', '赤いリボンの付いた金の小箱'],
  ['palm', '止まれの手', '白い手ぶくろの手のひら。正面、指をそろえて「止まれ」の形'],
  ['stone', '小石', '灰色の小石1つ。飛んでいる線3本'],
  ['trophy', '優勝の杯', '金の優勝杯。月桂樹の飾り'],
  ['badcrown', '割れた王冠', 'くすんだ金の王冠が、ななめに割れている'],
  ['spear', '槍', '長い銀の槍。先が光る。右上へ向けて斜め'],
  ['net', '網', '茶色い縄の網が広がったところ。ふちに重り'],
  ['ace', '切り札', '金色に強く輝くカード1枚。真ん中に大きな星の宝石'],
  ['throw', '投げるカード', '裏向きのカード3枚が、手裏剣のように回りながら右上へ飛ぶ'],
  ['bonfire', 'かがり火', '石の台で燃える金色のかがり火'],
  ['stopclock', '止まった時計', '金の丸い時計。ひびが入り、氷がついて止まっている。文字盤に字は無い'],
].map(([id, name, draw]) => ({ id, name, draw }));

// 組み合わせ: [当てはまるカード, 意味, 組み合わせ]
//   'heart^ @foe' … 主役ハート・右上に上向きの矢印・左下に相手の印 / 'v' 下向き / '!' 右下に禁止の輪 / '*3' 3つ並べる
//   'sword + boots' … 主役が剣・右下に小さく靴 / @me 自分(青い旗) @foe 相手(赤いかぶと) @self このモンスター(ゲームの円盤石)
//   カードの書き方は 'myLife'(種類の段を全部)か 'type.地上'(1枚だけ)
const RECIPES = [
  // ---- 条件: ねらう相手 ----
  ['any', 'いつでも', 'sunmoon'],
  ['ko', '倒せる相手', 'halo + sword @foe'],
  ['lowest', 'ライフが1番少ない相手', 'heartv @foe'],
  ['highest', 'ライフが1番多い相手', 'heart^ @foe'],
  ['strongest', '攻撃が1番強い相手', 'sword^ @foe'],
  ['attacker', '前に攻撃してきた相手', 'sword @foe'],
  ['leader', '相手のリーダー', 'crown @foe'],
  ['type.地上', '地上の相手', 'land @foe'], ['type.空中', '空中の相手', 'wing @foe'], ['type.水中', '水中の相手', 'drop @foe'],
  ['blood.純血', '純血の相手', 'gem1 @foe'], ['blood.混血', '混血の相手', 'gem2 @foe'],
  ['species', '決めた種族の相手', 'paw @foe'],
  ['foeStun', '攻撃できない相手', 'chain @foe'],
  ['foeCharge', '溜めている相手', 'swirl @foe'],
  ['foeAir', '空中に上がった相手', 'wing^ @foe'],
  // ---- 条件: ライフ・ガッツ・手札・山札 ----
  ['foeLife', '相手のライフ', 'heart @foe'], ['myLife', '味方のライフ', 'heart @me'], ['selfLife', 'このモンスターのライフ', 'heart @self'],
  ['myGuts', '自分のガッツが多い', 'flame^ @me'], ['myGutsLe', '自分のガッツが少ない', 'flamev @me'],
  ['foeGutsGe', '相手のガッツが多い', 'flame^ @foe'], ['foeGutsLe', '相手のガッツが少ない', 'flamev @foe'],
  ['myHand', '自分の手札が多い', 'hand^ @me'], ['myHandLe', '自分の手札が少ない', 'handv @me'],
  ['foeHandGe', '相手の手札が多い', 'hand^ @foe'], ['foeHandLe', '相手の手札が少ない', 'handv @foe'],
  ['myDeck', '自分の山札が少ない', 'deckv @me'], ['foeDeck', '相手の山札が少ない', 'deckv @foe'],
  ['myDiscard', '捨て札がたまった', 'discard^ @me'],
  // ---- 条件: 手札の中身・番・場 ----
  ['guardN', '守りのカードが手にある(枚数)', 'hand + shield @me'], ['guardKind.防御', '防御のカードが手にある', 'hand + armor @me'], ['guardKind.回避', '回避のカードが手にある', 'hand + boots @me'],
  ['bigInHand', '大技が手にある', 'hand + hammer @me'], ['areaInHand', '全体攻撃が手にある', 'hand + meteor @me'],
  ['breederInHand', 'ブリーダーのカードが手にある', 'hand + whistle @me'], ['breederN', 'ブリーダーのカードが2枚以上', 'whistle*2 @me'],
  ['breederUnused', 'まだブリーダーのカードを出していない', 'whistle + hourglass @me'],
  ['turnLe', '初めのうち', 'dawn'], ['turnGe', '終わりのほう', 'dusk'],
  ['myAlive.1', '味方が残り1体', 'pawn @me'], ['myAlive.2', '味方が残り2体', 'pawn*2 @me'], ['myAlive.3', '味方が残り3体', 'pawn*3 @me'],
  ['foeAlive.1', '相手が残り1体', 'pawn @foe'], ['foeAlive.2', '相手が残り2体', 'pawn*2 @foe'], ['foeAlive.3', '相手が残り3体', 'pawn*3 @foe'],
  ['koDiff.勝っ', '勝っている', 'trophy'], ['koDiff.負け', '負けている', 'badcrown'],
  ['myStun', '攻撃できない味方', 'chain @me'], ['myKo', '倒れた味方', 'halo @me'],
  ['field.自分の', '自分の全体カードがある', 'ring @me'], ['field.相手の', '相手の全体カードがある', 'ring @foe'], ['noField', '全体カードが無い', 'ring!'],
  ['foeBig', '相手の大技が来そう', 'hammer^ @foe'],
  // ---- 条件: このモンスター・守るとき ----
  ['selfFresh', 'まだ攻撃していない', 'sheath @self'],
  ['selfType.地上', 'いま地上', 'land @self'], ['selfType.空中', 'いま空中', 'wing @self'], ['selfType.水中', 'いま水中', 'drop @self'],
  ['selfStun', 'このモンスターが攻撃できない', 'chain @self'], ['selfAdv', '得意な相手', 'target^ @self'],
  ['incoming', 'ダメージを受けるとき', 'impact @me'], ['incomingKo', '受けると倒れる', 'impact + halo @me'], ['incomingArea', '全体攻撃を受けた', 'meteor @me'],
  // ---- 基本 ----
  ['tBalance', 'バランス型', 'scales'], ['tAttack', '攻め型', 'sword^'], ['tGuard', '守り型', 'shield^'], ['tSave', '溜め型', 'flame^'],
  ['tDisrupt', '崩し型', 'hammer + discard'], ['tBig', '大技型', 'hammer^'], ['tArea', '全体型', 'meteor^'], ['tFinish', '仕留め型', 'target + sword'],
  ['tRush', '速攻型', 'boots + dagger'], ['tSteady', '堅実型', 'shield + flame'], ['tJam', 'かく乱守り型', 'shield + discard'], ['tCalm', '慎重型', 'scalesv'],
  ['tFlex', '臨機応変型', 'vane'], ['tMill', '持久型', 'hourglass + deck'], ['tReckless', '捨て身型', 'sword + breakshield'],
  ['tHand', '手札を残す型', 'hand + lock'], ['tDeck', '山札節約型', 'deck + lock'], ['tFocus', '一点集中型', 'target + eye'],
  ['tSpread', '分散型', 'split'], ['tComeback', '逆転型', 'feather^'],
  // ---- モンスター: 攻撃 ----
  ['atk', '1番得な攻撃', 'sword + crown'], ['kind.ちから', 'ちからの技', 'fist'], ['kind.かしこさ', 'かしこさの技', 'orb'], ['kind.特殊', '特殊の技', 'prism'],
  ['cost.軽い技(ガッツ0〜1)', '軽い技', 'dagger + flame'], ['cost.中くらいの技(2〜3)', '中くらいの技', 'axe + flame'], ['cost.大技(4以上)', '大技', 'hammer + flame'],
  ['reach.全体攻撃', '全体攻撃', 'meteor'], ['reach.単体攻撃', '1体だけに攻撃', 'target'],
  ['eff.回避されない', '回避されない技', 'eye + sword'], ['eff.攻撃できなくする', '攻撃できなくする技', 'chain + sword'], ['eff.ガッツを減らす', 'ガッツを減らす技', 'flamev + sword'],
  ['eff.吸い取る', '吸い取る技', 'fang'], ['eff.2回攻撃', '2回攻撃の技', 'sword*2'], ['eff.防御で減らない', '防御で減らない技', 'spear + breakshield'],
  ['eff.回避されても半分', '回避されても半分の技', 'boots + impact'], ['eff.種族に強い', '種族に強い技', 'paw + sword'], ['eff.ダメージを割り振る', 'ダメージを割り振る技', 'split + sword'],
  ['eff.2枚同時', '2枚同時の技', 'card*2'], ['eff.手札に戻る', '手札に戻る技', 'boomerang'], ['eff.カード投げ', 'カードを投げる技', 'throw'],
  ['attach', '付けるカード', 'clasp + card'], ['attachKind.ダメージを上げる', '付ける: ダメージを上げる', 'clasp + sword'], ['attachKind.回避させない', '付ける: 回避させない', 'net'], ['attachKind.ガッツを軽くする', '付ける: ガッツを軽くする', 'clasp + flame'],
  // ---- モンスター: 特殊技・立ち回り ----
  ['spe.味方を回復', '特殊技で回復', 'leaf + prism'], ['spe.引く', '特殊技で引く', 'card + prism'], ['spe.空中になる', '特殊技で空中へ', 'wing + prism'],
  ['spe.安全になる', '特殊技で安全に', 'barrier'], ['spe.まゆと羽化', 'まゆと羽化', 'cocoon'], ['spe.のりうつる', 'のりうつる', 'ghost'],
  ['stance.この子から攻める', 'このモンスターから攻める', 'sword + dawn'], ['stance.この子は攻撃しない', 'このモンスターは攻撃しない', 'sword!'],
  ['stance.ライフの多い子が先に', '元気な子が先に', 'heart^ + sword'], ['stance.ライフの少ない子は温存', '弱った子は休む', 'moon + heart'],
  ['stance.攻撃は1回だけ', '攻撃は1回だけ', 'sheath'], ['stance.何回でも攻める', '何回でも攻める', 'sword*3'],
  ['disrupt.手札を捨てさせる', '相手の手札を捨てさせる', 'hand! @foe'], ['disrupt.山札を削る', '相手の山札を減らす', 'deck! @foe'], ['disrupt.ガッツを減らす', '相手のガッツを減らす', 'flame! @foe'], ['disrupt.番を飛ばす', '相手のターンを飛ばす', 'stopclock @foe'],
  // ---- モンスター: 守り・溜め ----
  ['guard', '守る', 'shield'], ['guardFirst.回避', '回避で守る', 'boots'], ['guardFirst.防御', '防御で守る', 'armor'], ['guardFirst.はね返す守り', 'はね返して守る', 'mirror'], ['guardFirst.半分にする守り', '半分にして守る', 'halfshield'],
  ['guardOver', '大きい攻撃だけ守る', 'shield + impact'], ['guardDie', '倒れるときだけ守る', 'shield + halo'], ['cover', '味方をかばう', 'shield + pawn'], ['noGuard', '守らない', 'shield!'],
  ['charge', '溜め技', 'swirl'], ['chargeKind.怒り', '怒り', 'rage'], ['chargeKind.次の番の技を倍', '次のターンに倍', 'swirl + hourglass'],
  // ---- ブリーダー ----
  ['bEff.回復する', '味方を回復する', 'leaf'], ['bEff.倒れた子を戻す', '倒れた子を戻す', 'feather + heart'], ['bEff.攻撃できないを消す', '攻撃できないを消す', 'chain!'],
  ['bEff.相手を攻撃できなくする', '相手を攻撃できなくする', 'chain + target'], ['bEff.相手のガッツを減らす', '相手のガッツを減らす', 'flamev + target'], ['bEff.両方のガッツを0にする', '両方のガッツを0に', 'flame!'],
  ['bEff.山札からガッツへ', '山札からガッツへ', 'deck + flame'], ['bEff.カードを引く', 'カードを引く', 'deck + card'], ['bEff.捨て札から拾う', '捨て札から拾う', 'discard + card'], ['bEff.手札を引き直す', '手札を引き直す', 'shuffle + hand'],
  ['bEff.もう1回攻撃させる', 'もう1回攻撃させる', 'shuffle + sword'], ['bEff.合体する', '合体', 'fuse'], ['bEff.付ける札をただにする', '付けるカードをただに', 'gift + clasp'], ['bEff.守りを名指しで封じる', '守りを封じる', 'breakshield + target'],
  ['bEff.捨て札を山札に戻す', '捨て札を山札に戻す', 'shuffle + deck'], ['bEff.小さく攻撃する', '小さく攻撃する', 'stone'],
  ['save', 'ガッツを多めにためる', 'flame*3'], ['gutsN', '決めた枚数だけガッツに', 'bonfire + card'], ['keepGuard', '守りのカードを残す', 'shield + lock'],
  ['gutsOrder.重い札', '重いカードからガッツに', 'bonfire + hammer'], ['gutsOrder.使えない札', '使えないカードからガッツに', 'bonfire + discard'],
  ['stop', '攻撃をやめる', 'palm'], ['ace', '切り札', 'ace'], ['holdBreeder', 'ブリーダーのカードを出さない', 'whistle!'],
  // ---- 全体カード ----
  ['fieldCard', '全体カードを出す', 'ring'], ['fieldKind.ダメージを足す', '場: ダメージを足す', 'ring + sword'], ['fieldKind.払うガッツを変える', '場: 払うガッツを変える', 'ring + scales'],
  ['fieldKind.大きいダメージを封じる', '場: 大きいダメージを封じる', 'ring + barrier'], ['fieldKind.山札を削る', '場: 山札を削る', 'ring + deck'], ['fieldKind.純血のプライド', '場: 純血のプライド', 'ring + gem1'],
  ['fieldKind.技の種類を封じる', '場: 技の種類を封じる', 'ring + chain'], ['fieldKind.持ちょうを変える', '場: 特徴を変える', 'ring + wing'], ['fieldKind.じわじわ減らす', '場: じわじわ減らす', 'ring + poison'],
  ['fieldKind.ガッツの上限', '場: ガッツの上限', 'ring + lid'], ['fieldKind.出すと引く', '場: 出すと引く', 'ring + card'],
].map(([key, title, r]) => {
  const m = r.match(/^([a-z0-9]+?)(?:(\^|v|!)|\*(\d))?(?: \+ ([a-z0-9]+))?(?: @(me|foe|self))?$/);
  const known = (id) => PARTS.some((p) => p.id === id);
  // 'cocoon' のように v で終わらない名前と、'heartv' の v を取り違えない
  let [, main, mod, n, sub, side] = m || [];
  if (main && !known(main) && known(main + (mod || ''))) { main += mod; mod = undefined; }
  return { key, title, recipe: r, main, mod: mod || '', n: Number(n) || 1, sub: sub || '', side: side || '' };
});
const cards = () => {
  const src = require('fs').readFileSync(require('path').resolve(__dirname, '../../../monster-hero/src/parts/82-card-tactics-core.jsx'), 'utf8');
  return new Function(`${src.slice(0, src.indexOf('const CARD_TACTIC_BY_ID'))};return CARD_TACTIC_CARDS;`)();
};
const recipeOf = (c) => RECIPES.find((r) => r.key === c.id) || RECIPES.find((r) => r.key === c.g) || null;
module.exports = { PARTS, RECIPES, cards, recipeOf };
