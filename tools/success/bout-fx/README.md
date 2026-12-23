# モンサクの試合の新しい演出: 作る・撮る道具

本体は `monster-hero/src/parts/56-monsuc-boutfx-*.jsx`(gl 描く道具 / tex 小さな絵 / techs 技の表 / show 部品と体の動き / stage 舞台 `MsxBoutStage`)。印は `RELEASE_FLAGS.monsucBoutNew`。道具は `window.__MSX_BOUT = true` で開く。

- `bout-shoot.js` 本物の試合の画面で撮る(見本の試合 約31秒・1技ずつ・全技)。使い方はファイルの頭
- `bout-techs-check.js` 全349技に絵が付いているかの検査
- `bout-techs.js` 技ごとの「何が起きる技か」(もとの表は `docs/progress/monsuc-bout-20261222/TECHS.md`)
- `bout-log.js` 見本の試合の記録(数字は作り物。ゲームの計算は使わない)
