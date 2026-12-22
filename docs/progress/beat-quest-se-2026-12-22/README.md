# ビートクエストの効果音(戦いの終わり・強化・合成。2026-12-22)

頼み: オンガクくん(窓口の決め)。音は社長OK済みの物。公開の印は false のまま。

- 戦いの終わり: 途中の撃破 `su-success` / 宝箱 `su-gather` / クエストクリア `su-win` / 修行完了 `su-levelup` / 倒れた・逃げられた `su-lose`。1つの戦いで1回・K.O. の場面を見終えてから
- 最後の勝ち負けは札でなく結果の画面に出るので、そちらでも同じ口(`beatQuestOverSe`)を呼ぶ
- 今週のボスの時間切れは、画面が「勝ち」の形(4ターン終了!)で出るので `su-win`。ムーが姿を変えて続く場面では鳴らさない
- 強化: 1回目と、指を離した時の最後の1回 `rt-enh-line`。+6 からの賭けは 成功 `rt-enh` / 失敗 `su-fail`(武器も同じ)。合成 `su-fuse-light`

確かめ: `node tools/mode/beat-quest-se-check.js`

動画の撮り方(音つき): 途中の撃破 `node tools/mode/beat-quest-polish-battle-shoot.js --out <フォルダ> --ep 65 --mode new --video --ko --after --step 1`。`--step 1` を外すと最後のボス。見本: 途中の撃破 [battle-end.mp4](battle-end.mp4)・クエストクリア [quest-clear.mp4](quest-clear.mp4)

- K.O. の瞬間が割れないよう、爆発(`se-raid-boom-big`)だけ -3dB。見本の山は 1.02〜1.07 → 0.88(オンガクくんの測り)
