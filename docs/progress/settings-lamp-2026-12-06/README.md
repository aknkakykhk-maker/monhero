# 設定の選択中の色と入/切を PARTS §10 で作り直す(AIっぽさをなくす 広げ B)

台帳 r1205-064・追跡表 r1205-072。見た目だけ(設定の値・保存キー・押したときの処理は前のまま)。
決まり: ui-rules §3-3(切り替え)・PARTS §10(`SegSwitch` へこむ切り替え・`LampToggle` ランプ)。

## 何を変えたか

| 所 | 前 | 後 |
| --- | --- | --- |
| 2〜4択(タクティクスバトル画面・行動カード・画面の軽さ・結果の長さ・新しいバージョンのお知らせ・助手のひとこと・助手ライフの画面) | 2列の升ボタン。選択中は**水色の地**、各ボタンに2行(名前 + 9〜10px の説明) | **へこむ切り替え**(選んだ側が押し込まれて黄)。説明は選んでいる物の1行(11px)だけを下に |
| 入/切(待機中の動き・画面の揺れ など 10項目・ホームの助手コメント・助手どうしの会話・時間帯の2つ・自動ダウンロード) | 「入」「切」「動かす」「止める」などの2つの升 | **ランプ**(灯っていれば入。札が押し込まれたまま)。名前は項目の題 |
| 音量設定の窓 | 「🔊 音はオンです」の字のボタン | ランプ「音を出す」 |
| 時間帯の見出し | 頭に時間帯の絵文字 | 字だけ |

- 保存する値は前と同じ(`mh_battle_fx_v1` の `'ON'/'OFF'`・`mh_*` の各キー)。ランプは `on ? 'ON' : 'OFF'` を渡すだけ
- `SegSwitch` に、各ボタンへ `data-*` を付ける口(`items[].attrs`)を足した(検査が `data-battle-card-look` などで押すため)
- 撮影の道具 `visual-shoot.js` に `SHOT_SCROLL=mid|bottom`(送ってから撮る)を足した

## 止め絵(左 前 / 右 後)

| 画面 | 390×844 前 | 390×844 後 | 320×568 前 | 320×568 後 |
| --- | --- | --- | --- | --- |
| 設定(上) | ![](shots/settings-top-390-before.webp) | ![](shots/settings-top-390-after.webp) | ![](shots/settings-top-320-before.webp) | ![](shots/settings-top-320-after.webp) |
| 設定(中) | ![](shots/settings-mid-390-before.webp) | ![](shots/settings-mid-390-after.webp) | ![](shots/settings-mid-320-before.webp) | ![](shots/settings-mid-320-after.webp) |
| 設定(下) | ![](shots/settings-bottom-390-before.webp) | ![](shots/settings-bottom-390-after.webp) | ![](shots/settings-bottom-320-before.webp) | ![](shots/settings-bottom-320-after.webp) |
| バトル設定(上) | ![](shots/settings-battle-top-390-before.webp) | ![](shots/settings-battle-top-390-after.webp) | ![](shots/settings-battle-top-320-before.webp) | ![](shots/settings-battle-top-320-after.webp) |
| バトル設定(中) | ![](shots/settings-battle-mid-390-before.webp) | ![](shots/settings-battle-mid-390-after.webp) | ![](shots/settings-battle-mid-320-before.webp) | ![](shots/settings-battle-mid-320-after.webp) |
| バトル設定(下) | ![](shots/settings-battle-bottom-390-before.webp) | ![](shots/settings-battle-bottom-390-after.webp) | ![](shots/settings-battle-bottom-320-before.webp) | ![](shots/settings-battle-bottom-320-after.webp) |
| 音量設定の窓 | ![](shots/settings-sound-top-390-before.webp) | ![](shots/settings-sound-top-390-after.webp) | ![](shots/settings-sound-top-320-before.webp) | ![](shots/settings-sound-top-320-after.webp) |

## 確かめ表(ui-rules §15 のうち関わる物)

| # | 見ること | 結果 |
| --- | --- | --- |
| 1 | はみ出し・切れ・重なり | ✓ 前にあった「横いっぱいに/出す」「同じ画面は1日/1回」の最後だけ落ちる折れが無くなった |
| 4 | 押せる物 44px 以上 | ✓ へこむ切り替え 44px・ランプ 48px |
| 5 | 字は10px以上 | ✓ 前の 9px の説明(「従来のタクティクス表示」)が無くなった |
| 9 | 選択中は黄 | ✓ 水色の選択中を全部やめた |
| 14 | 言葉の途中で折れない | ✓ 助手ライフの画面の説明に `jaWrap` を足した |
| 20 | 切り替えが形で分かる・「ON/OFF」の字が無い | ✓ |

残り(この仕事の外): 設定のトップの「絵文字 + 題 + 説明 + ›」の入口の行(§0b-1 の羅列)・音量の「−」「＋」が 40px・BGMアレンジの窓。
