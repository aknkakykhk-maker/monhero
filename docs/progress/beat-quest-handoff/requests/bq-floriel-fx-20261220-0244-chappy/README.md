# フロリエルの専用演出・音

**先の便**：[本人技](../bq-floriel-self-20261220-0242-chappy.md)・[専用武器](../bq-floriel-weapon-20261220-0242-chappy.md)。この便は `39-beat-quest-battle.jsx` のみ。新しい配信素材は足さず、mainにある公式18組を使用。演出名はフロリエルの個体・技枠・確定名を照合。既存の音量・ミュートを管理するSE経路を使用。画面を飛ばしたら専用音を停止。最初の2枠と武器の従来の解放・装備条件は変更無し。武器の汎用の形・添えの技はそのまま。

- **幽幻なる氷華の大輪**：[幅320](floriel-bq-320x568.webp) · [縦390](floriel-bq-390x844.webp) · [横844](floriel-bq-844x390.webp)
- **雪原の花よ奇跡を灯せ（回復）**：[縦390](floriel-bq-heal-390x844.webp) · [横844](floriel-bq-heal-844x390.webp)

写真は検証データを通した実際の演出部品の画面。フロリエルの技名に限りフィニッシュ帯を折り返し、翼を左端へ寄せ過ぎない。本人の専用演出・音の試験成績は[こちら](scene-results.json)。先便の武器詳細も[縦横18表示](weapon-view-results.json)で確認済み。

### 確かめ方
1. 基準mainの検証用コピーに先便の本人技差分・武器差分を適用。次に [motion.patch](motion.patch) を `git apply --check` して適用する。4編集元（39-turn、39-core、39-gear-ui、39-battle）は構文変換に合格。技効果・酒場・体験版フラグの既存点検を確認。
2. `NODE_PATH=/path/to/node_modules CHROMIUM=/path/to/chromium node scene-check.cjs <候補checkout> <ゲーム素材のルート> <結果の書き出し先>`。React・React DOM・esbuild・playwright-core使用。ゲーム素材のルートは `images/` と `audio/` を含むディレクトリ。新規PCブラウザ、通信はローカル、結果は架空。SEのフォーマットとファイルが読み込めることは実デコード、ミュート・強制終了は既存SE経路への呼び出し境界の確認。実機の聴感と公式CIは別。
