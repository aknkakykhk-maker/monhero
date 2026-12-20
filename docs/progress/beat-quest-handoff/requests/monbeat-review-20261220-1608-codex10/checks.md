# 再現と測定

作業対象は main `3546f946`。プロジェクト直下で `python3 tools/serve.py 8899` を起動し、NodeからPlaywrightが読める所で実行。以下の `D` はこの資料を置いたフォルダ。端末内の保存は実行ごとに使い捨てる。Chromiumの場所は `CHROME`、写真の保存先は `OUT` で替えられる。保存先の下に幅ごとのフォルダを作る。

```sh
for w in 320 390 844
do
  for mode in songs walk touch return empty
  do
    W=$w MODE=$mode node "$D/play.cjs"
  done
done
W=320 MODE=shop node "$D/play.cjs"
python3 "$D/contrast.py"
git apply --check "$D/return.patch" "$D/songs.patch"
```

- songs はモード選び、ソロ、曲名順、ランダム、難易度、演奏の幕まで。touch はお気に入り、絞り込み、NORMALを始めてⅡ、中断、元の曲、モード選び、中級と無限回廊の素潜り、演奏開始、Ⅱ、中断、各結果まで。最初のカウント中はⅡを押しても止まらない仕様なので、始まったのを待って押す。
- return は中級と無限で同じ道をもう一度タップし、帰還後の入口で再開できないことまで確認。empty は最後の♡を外したあとにランダムを押し、選択が変わらず、決定で演奏に入れることを確認。shop は店の最下段の札へ指のスワイプを送り、選んでから何も買わずに戻る。
- walk は `tools/mode/rhythm-dungeon-wide-walk.js` を再利用。入口、地図、3択、曲、強化、拾得、扉、店、前室、番人、帰還、装備、無限の入口・地図・曲・帰還。中級での通過点、装備、次の部屋等を検査用に設定し、既存の横画面検査と同じ判定で、スクロール欄の外と実際の切れを区別した。各幅のJSONはステップごとの文字と操作部品の位置。hit はボタン全体の中心の前面に自分かその子がいるか。スクロールで隠れた曲、非表示の複製、重ねた窓の背後も入るため false だけで不具合と判定しない。
- 今と案は同じページで一時的に文字・CSS・無効表示だけを差し替えて撮った。中断する前に文言を戻し、実際の行き先を確認した。Bの付いた写真が案。結合ファイルと配信物は作っていない。
- 色の測定は[数表](./contrast.txt)と[計算](./contrast.py)。同画面で文字を透明にした背景も記録し、鍵の絵を除いてRGBのどれかに20以上差があった画素を使う。文字色はCSSの指定値。sRGBから求めた相対輝度に0.05を加え、明るい方を暗い方で割った。しきい値は見づらい部分を拾う目安。全曲や全端末での合格判定には使えない。10pxの行の高さ12.5pxは今と案で同じ。

## コードの場所と試験

- `monster-hero/src/parts/30-rhythm-play.jsx` の data-rhythm-pause-exit、`60-app.jsx` の rhythmDungeonAbandonFloor、`80-screen-rhythm-dungeon.jsx` の start・result・entry-endless。開始時の rhythmDungeonUseOne が回数を使い、中断時は進行中の回を閉じる。案は表示だけ。通常ソロ・マルチ・比較・練習・鑑賞・クエストの文言は変えない。既存のデバッグ表示検査は、ダンジョン2通りを明示して区別する条件にした。
- `29-rhythm-screens.jsx` の pickRandom は候補ゼロなら何もしない。案はソロのボタンで同じ候補の有無を見せる。絞り込んでも選択を残す仕様はそのまま。`58-screen-rhythm.jsx` のソロの詳細欄だけに鍵の帯を足す。
- 既存の tools/mode の検査結果は rhythm-song-select 57、rhythm-player-screen-debug 15、rhythm-dungeon 75、同 floors 52、v2 160、effects 51、hs 30、v2-browser 58、wide-browser 389。いずれも末尾に -check.js を付けたもの。wide-browser は横844と横568、縦390と320から横に切り替えた場合も含む。
- 2本の差分は git apply --check 通過。試作のソース4部品と tools/mode/rhythm-player-screen-debug-check.js だけをこの資料の横の testsrc/ に元の相対パスで複製して差分を当てた。プロジェクト直下で `node "$D/validate.cjs"` を実行し、Babel parserで4部品を読め、結合ソースを読む時だけメモリ上で差し替える形で試作の静的検査15項目が通ることを確認。写真は表示を試したもの。差分適用後の通常ビルドと配信版の再検査は未実施。
