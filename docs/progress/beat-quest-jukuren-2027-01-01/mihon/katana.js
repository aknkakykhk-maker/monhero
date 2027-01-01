// 刀の30個(案)。表と画面の見本の両方が、ここだけを読む。数字は仮
//   sys … toku 武器の特性 / nou 能力 / waza 技 / sodachi 育ち   always … 何を持っていても効く   trial … 節目の試練に勝つと覚える
//   同じ名前・同じ働きを、いまのアビリティ・刻印・防具の刻印と重ねない(突き合わせは ../TSUKIAWASE.md)
(function (root) {
  const t = (lv, name, say) => ({ lv, sys: 'toku', name, say });
  const n = (lv, name) => ({ lv, sys: 'nou', name, always: true });
  const w = (lv, rank, trial) => ({ lv, sys: 'waza', rank, trial });
  const LIST = [
    t(1, '初太刀', '戦いで最初の技：クリティカル率 +20'),
    n(3, '攻撃 +3'),
    w(5, 1),
    t(8, '研ぎ直し', 'クリティカルが出なかった次の技：クリティカル率 +10'),
    n(10, '攻撃 +4'),
    { lv: 12, sys: 'sodachi', name: '打ち込み', say: '刀の熟練値 +10%' },
    w(15, 2),
    t(18, '返す刀', 'クリティカルの次の技：消費ガッツ −20%'),
    n(20, '攻撃 +5'),
    t(23, '見切り', '被弾ごと：クリティカル率 +5（最大4回・クリティカルで解除）'),
    { lv: 26, sys: 'waza', name: '手の内', say: '熟練の技：消費ガッツ −2' },
    n(28, '攻撃 +5'),
    w(30, 3, true),
    { lv: 30, sys: 'sodachi', name: '免許', say: '熟練の技：どの武器でも使える', trial: true },
    t(34, '連ね斬り', 'クリティカル連続ごと：クリティカルダメージ +6%（最大3回）'),
    n(37, '攻撃 +5'),
    t(40, '継ぎ太刀', 'クリティカルの後：次に動く仲間のクリティカル率 +10'),
    t(43, '残心', 'クリティカルの後：次の被ダメージ −10%'),
    n(46, '攻撃 +6'),
    w(50, 4, true),
    t(55, '鞘走り', 'クリティカルごと：EXゲージ +3'),
    n(60, '攻撃 +7'),
    t(64, '血振り', 'クリティカルで敵を倒した時：ガッツ +15'),
    { lv: 68, sys: 'waza', name: '二の手', say: '熟練の技の次の、武器の技：ダメージ +10%' },
    t(72, '無拍子', 'クリティカルの次のラウンド：隊で最初に動く'),
    { lv: 76, sys: 'sodachi', name: '朝稽古', say: '刀の技を使わない戦い：熟練値 +50%' },
    t(81, '真っ向', '敵のライフ70%以上：クリティカルダメージ +15%'),
    n(87, '素早さ +2'),
    t(94, '澄み切り', 'MARVELOUS 90%以上：必ずクリティカル（通常95%）'),
    w(100, 5, true),
  ];
  // 熟練で覚える刀の技(効果は刀だけの新しい1種類・名前はモンスターごと)。[威力, ガッツ, 追い斬り%]
  const RANKS = [[13, 17, 10], [18, 22, 15], [24, 28, 20], [32, 36, 25], [42, 45, 30]];
  const NAMES = { Eiki: ['一分咲き', '三分咲き', '七分咲き', '満開一閃', '絶華・万桜'] };
  const tech = (sp, rank) => { const [power, guts, v] = RANKS[rank - 1]; return { name: NAMES[sp][rank - 1], rank, power, guts, say: `クリティカル時：追い斬り ${v}%` }; };
  // 「刀」の印がある行の「技」「クリティカル」は、どれも刀の技の事(画面では毎行くり返さない)
  root.JUKUREN_KATANA = { LIST, RANKS, NAMES, tech, over: { from: 110, every: 10, say: '刀のクリティカルダメージ +1%' } };
  if (typeof module !== 'undefined') module.exports = root.JUKUREN_KATANA;
})(typeof window !== 'undefined' ? window : globalThis);
