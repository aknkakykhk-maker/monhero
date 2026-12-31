# ビートクエストのお祝いとボス登場(番号22・r1226-728)

絵: 枝 `codex-celebrate-art-1231` の46枚から、使う44枚だけを `monster-hero/images/fx/celebrate/` へ。もや消しと縮めは `tools/mode/art/beat-quest-celebrate.py`(元の絵は原寸のまま枝に残る)。
部品: `monster-hero/src/parts/39-beat-quest-celebrate.jsx`。見せるだけで、手に入れる計算・確率・保存・順位には触れない。

## いまの状態

代表の3つは社長OK(r1226-745「この形で広げる」・長さもこのまま)。レベルアップ・記録更新・環境音へ広げた。**公開(体験版にも出る)の前に、窓口が社長へもう一度聞く。** 送るのは #11372 が main に入った後。

- 動画: `daihyo-3-390.mp4`(代表の3つ)・`hirogeta-390.mp4`(レベルアップ → 記録更新 → 物語の環境音 → 第2章第10話で歌が戻る所)
- 環境音は15種のうち13種を使った。夏祭りの夜(`amb-matsuri`)・雪の夜(`amb-snow`)は、いまの台本に合う場面が無いので入れていない
- 第2章から先の物語は、曲なし・場所の環境音だけ(ゲームの外の広場だけ今までの曲)。例外は1つ: 第2章第10話の、ミーアの歌が戻る行から場面の終わりまでは曲を鳴らす(r1226-748)。曲は仮の割り当て(`monsuc_training`)のまま。場所の表は `39-beat-quest-story-sound.jsx` の `BEAT_QUEST_FAR_AMB`。見張りは `beat-quest-story-sound-check.js`
- 第1章の音は変えていない(音を奪われた話の流れに合わせて決めてある)

## どこで出るか

| 場面 | 出る時 | つなぎ先 |
| --- | --- | --- |
| 宝箱 | 戦いに勝って、戦利品のカードが並ぶ前。並ぶ物のうち、いちばん良い段階の箱が出て、開いた所からカードが飛び出す | `39-beat-quest-loot.jsx` |
| 装備を手に入れた | 「受け取る」を押して、記録に書けた後 | `39-beat-quest-loot.jsx` |
| ボス登場 | 道中 → ボスの切り替え。同じボスへの2回目からは短い | `39-beat-quest-cut.jsx` |
| レベルアップ | 経験値のゲージが満ちた後。柱が足もとから伸び、輪が開き、題字の後ろで翼が開く | `39-beat-quest-lvup.jsx` |
| 記録更新 | 今週のボスの最大ダメージを更新した時の、結果の画面(1つの結果で1回) | `80-screen-rhythm-quest.jsx` |
| ボス登場(ボスから始まる戦い) | 戦いを開いた時 | `39-beat-quest-foe-look.jsx`・`39-beat-quest-battle.jsx` |

- 長さ(押すと飛ばせる): 装備 ふつう1.1秒・レア1.8秒・エピック2.9秒・伝説4.7秒 / 宝箱 1.0・1.5・2.2・3.1秒 / ボス 初めて2.6秒・2回目から1.6秒(前は1.5秒)
- 「演出」短く … 装備は現れる所から短く・宝箱は出さない。「演出」なし・端末の「動きを減らす」… どちらも出さない

## ほかの画面での使い方(無限回廊・ビートアタックでも同じ物が使える)

```js
// 段階 tier … 'N' ふつう・'U' レア・'R' エピック・'L' 伝説(装備の rarity と同じ)
beatQuestCelWarm('item', tier);            // 少し前に呼ぶと、絵と音を先に読む(呼ばなくても動く)
await beatQuestCelItem({ tier, art: <BeatQuestResultDropArt info={info} />, name: '王城の銀大盾' });   // 閉じたら終わる。label で段階の字も替えられる

const box = beatQuestCelChest({ tier, onOpen: () => 中身を出す(), onDone: () => {} });   // onOpen は必ず1回。画面を閉じる時は box.stop()

await beatQuestCelRecord({ title: '最高記録', value: 12480, unit: '' });   // 数が回って止まり、冠がのる。value を省くと字だけ

<BeatQuestCelPlate el="fire" name="番人の名前" at={300} />    // ボスの名前の枠。親に --ph(枠の高さ)と top を渡す。DOM から作るなら beatQuestCelPlate(el, name)
```

- 保存に書けた**後**に呼ぶ。見せ場の途中で閉じても、品が残るように
- 動画に撮る: `node tools/mode/beat-quest-celebrate-video.js --scene item|chest|boss|loot|lvup|record|story --tier L --out <mp4>`(部品を直している間は `--live` で、作り直さずに撮れる)
