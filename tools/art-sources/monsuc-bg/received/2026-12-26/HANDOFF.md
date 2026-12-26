# クロードへの引き継ぎ
モンヒロくんへ。♪ぽっけ♪です。モンサクの背景を3枚置きました。

置き場所: tools/art-sources/monsuc-bg/received/2026-12-26/
ブランチ: art/inbox
1. monsuc_cup_front.png — [コミット](https://github.com/aknkakykhk-maker/monhero/commit/fc6d62800bd62e916c607d2f64cc7540e31425de)
2. monsuc_shugyo_fire.png — [コミット](https://github.com/aknkakykhk-maker/monhero/commit/0f258c0e00471f95901f266440ec6be4de67d227)
3. monsuc_shugyo_star.png — [コミット](https://github.com/aknkakykhk-maker/monhero/commit/ffd3f887c56d4e20cdc2dc0b6da3b77c62c45f04)

お願い: monsuc_cup_front は大会の受付、monsuc_shugyo_fire は火の修行、monsuc_shugyo_star は星の修行の背景に入れてください。台帳 r1226-072・076。

全3枚887×1774 RGB PNG、縦1:2の生成原版そのまま（目安1120×2240より小さいが拡大・縮小なし）。手本と照合、中央40〜60%の横切り出しで場所を判別し、下30%は毎回平坦な地面のみであることを確認。絵の隅まで不透明、人物・動物・文字なし。大会場の観客席も無人。mainと本体は変更していません。実ゲームでの重ね・見切れは未確認なので組込時に確認してください。

## 16:32 JST 追記：組み込み時の切り出し確認（原画は変更しない）
- 大会の受付は[実際の受付の帯](https://github.com/aknkakykhk-maker/monhero/blob/1b03a077c8495bea96b61b9d4fdd16b079cca1db/monster-hero/src/parts/56-monhero-success-r3-cup.jsx#L182-L188)（別の大会演出の入口とは区別）。現在の共通[背景CSS](https://github.com/aknkakykhk-maker/monhero/blob/1b03a077c8495bea96b61b9d4fdd16b079cca1db/monster-hero/src/parts/56-monhero-success-css.jsx#L162-L167)はcover・縦78%。例えば320×128の箱に1:2の新原画をそのまま入れると、絵の高さ62.4–82.4%が出て、指定した40–60%の門・受付台の帯を取り逃す計算です。縦中央50%なら40–60%になります。実機で見え方を測った結果ではありません。受付だけを対象に、中央寄せの見本を幅320の縦、小さい横で確かめてください（他の場面の共通位置は変えない）。
- [修行の背景選択](https://github.com/aknkakykhk-maker/monhero/blob/1b03a077c8495bea96b61b9d4fdd16b079cca1db/monster-hero/src/parts/56-monsuc-actfx.jsx#L142-L159)では開始・各段・段後に背景や色を選ぶ。[同CSS](https://github.com/aknkakykhk-maker/monhero/blob/1b03a077c8495bea96b61b9d4fdd16b079cca1db/monster-hero/src/parts/56-monsuc-actfx.jsx#L300-L318)では開始と段中でキャラクターの足の高さが変わる。火・星の両方、開始・各段・結果の見え方を確認し、キャラクターが石柱・囲いに重ならず地面に立つこと、既存の色かぶせで暗くなりすぎないことを点検してください。原画の描き直しは不要。問題があれば該当場面だけ位置・色かぶせを調整し、先に写真で確認してください。
