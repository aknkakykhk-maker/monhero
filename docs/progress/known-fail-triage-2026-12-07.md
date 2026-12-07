# 元から落ちている検査の仕分け(2026-12-07 r1207-012)

社長「最近いくら何でも遅すぎる それでいて不具合も多いし」→「減らす」。開発部(クラフトくん)が
`tools/run-checks-known-fail.json` に載っていた **62 本**を main のまま1本ずつ回し直して仕分けた。

- **直した**: 検査の側が古い・誤検出・ファイルの写し忘れ。直したあと通る
- **外した**: もう守る物が無い・古い項目。検査を丸ごと消したのは1本(下の「まとめた」)、ほかは項目だけ外した
- **まとめた**: 同じ所を別の検査が重ねて見ていた
- **担当の部で直す**: 画面・データの本物のずれ、または外すと危ない(保存データ・ランキング・公開中の譜面)。外していない

## 直した(6本)

- `card/card-bubble-text-check.js` … 誤検出。三項の `a.length<2?text:<>…` を「吹き出しへ渡す text に部品」と読んでいた。物の項目の `text:` だけを見る
- `novel/xmas-novel-se-check.js` … 事件簿の台本の効果音 `glass-shatter` の音のファイルを `monster-hero/audio/` へ写し忘れていた(素材庫には有る)。写した。**ゲームの中で「ガラスが割れる」の音が鳴るようになる**
- `mode/rhythm-flower3-event-check.js` … 終わったイベント(11/30 まで)の「開催中は無料」を、今の時刻で決まる鍵で見ていた。開催中の時刻の値段で見る
- `assistant/life-success-entry-check.js` … β3 でききにも「きき編」ができたのに「いまはみゅあ編だけ」を期待していた。今の文(きき編で)へ
- `browser/feature-check.js` … ミュートのボタンが 🔇/🔊 から音量設定の「音を出す」の切り替え(`data-audio-mute-lamp`)に変わったのに古い押し先を探していた
- `layout-consistency-check.js` … 「1行に3商品」の照合が、クラス名に `mh-market-grid` が足されて外れていた(3列のまま)。下の2項目は外した

## 外した(項目だけ・4項目)

- `layout-consistency-check.js` 「所持数と詳細ボタンは同じ高さの1行(22px)」 … マーケットの札の作り直し(r1205-063 A)で書き方が変わった文字列の照合。はみ出し・高さは画面を開く検査が見ている
- `layout-consistency-check.js` 「購入ボタンはカードの下端(mt-auto pt-2)」 … 同上
- `boot/changelog-order-check.js` 「書いてある順も日付の新しい順」 … 表示は並べ替えで必ず日付順(その項目は残す)。時刻で出す項目(12/31 04:00 など)は書いた所と日付が必ず逆になる
- `ui/screen-effects-check.js` ③「表の目印が本体にちょうど1つ」「表の件数 = setTimeout の数」 … STEP 6(切り出し)の間だけ要った突き合わせ。表は誰も直しておらず 193 か所 / 164 行。止まる・止まらないは①②が実際に動かして見ている

## まとめた(③ 重なり)

- `assistant/assistant-life-home-faces-small-check.js` を消し、`assistant/assistant-life-home-layout-check.js` へまとめた。
  2本とも HOME の顔バッジを同じ見張り(`homeFacesProblems`)で 667×375・844×390・390×844・375×667 の4つの大きさで回していた。
  home-layout に小さい横 568×320 と「顔バッジとドックのボタンが画面の中」を移した(ブラウザを開く回数が5回減る)。
  faces-small の落ち(「ボタンが画面の外 .mh-home-side-btn」)は、閉じたメニュー(☰)の中のボタンを数えていたためで、移すときに閉じたメニューの中は数えないようにした(通る)
- `boot/ja-wrap-beat-screen-check.js`(extra・tutorial の部分) … 曲えらびの「HARD」の切れを base・extra・tutorial の3本が数え、
  練習の案内は14枚ぶん重ねて 182 件にしていた。直したあと tutorial は通り、extra は 12 件 → 1 件(HELL の鍵の画面の吹き出しの「…」切れ・ビート部)。曲えらびそのものの切れは base だけが数え、extra・tutorial は背景の曲えらびの切れを数えない・案内は枚の番号を外して1つに数える

## 担当の部で直す(外していない)

| 検査 | 部 | いまの落ち方(要点) |
| --- | --- | --- |
| assistant-bond-reward-browser-check.js | 助手部キズナ | ききの Lv2〜30 の一覧が 40 まで出る |
| assistant/assistant-art-scenes-check.js | 助手部ナカヨシ | 部屋・場面で顔の左右が切れる(えるびん・ようこ) |
| assistant/assistant-life-browser-check.js | 助手部ナカヨシ | HOME の顔バッジの数(11/29 の「3人まで全員・4人以上は顔2つ+N」に検査が追いついていない見込み) |
| assistant/assistant-life-clarity-check.js | 助手部ナカヨシ | 見守る・贈るの札に上がるものが出ない |
| assistant/assistant-life-friend-bond-browser-check.js | 助手部オトズレ | お客さん帳が小さい画面で縦にはみ出す |
| assistant/assistant-life-friend-browser-check.js | 助手部オトズレ | HOME の「🏘 n」が顔バッジ・ほかのボタンに重なる |
| assistant/assistant-life-furn-browser-check.js | 助手部オクリモノ | お知らせの帯に贈った家具と仲良し度の量が出ない |
| assistant/assistant-life-home-layout-check.js | 助手部ナカヨシ | 顔バッジの数(上と同じ)・吹き出しの文字が見つからない |
| assistant/assistant-life-map-check.js | 助手部ナカヨシ | 地図の札・人が重なる |
| assistant/assistant-life-scene-stand-browser-check.js | 助手部ナカヨシ | みゅあ・ももすけの立ち絵が 54% 重なる |
| assistant/assistant-life-sheet-close-check.js | 助手部ナカヨシ | 「閉じる」の印の無いシートがある |
| assistant/assistant-life-sleep-eyes-check.js | 助手部ナカヨシ | ドラの寝顔(眼鏡を外した顔) |
| assistant/assistant-life-solo-browser-check.js | 助手部ナカヨシ | お知らせの帯に仲良し度の量が出ない |
| assistant/assistant-life-taste-check.js | 助手部ナカヨシ | 押す所が見つからず 30 秒で止まる |
| assistant/assistant-life-ux-check.js | 助手部ナカヨシ | 家の上の「得」の行が無い |
| assistant/assistant-masmon-battle-row-check.js | 助手部キズナ | 部屋に「マスモンで対戦(β)」の行が出ない |
| assistant/bubble-fold-all-check.js | 助手部ココロ | HOME の吹き出しが出ない |
| assistant/life-peer-label-check.js | 助手部ナカヨシ | 線の上の札が0 |
| audio/auto-bgm-picker-browser-check.js・audio/bgm-check.js | 開発部 | BGM 設定・アレンジの窓を閉じられない |
| audio/title-bgm-check.js | 開発部 | 起動のタップがトップ画面まで届く・クリスマスの曲を HOME の曲と認めない |
| battle/monsuc-arena-check.js | 開発部 | モンサクの闘技場で技の札の字がはみ出す(Pandora・幅390) |
| battle/xmas-flow-browser-check.js・battle/xmas-story-tab-browser-check.js | バトル部 | ビートで挑むと曲えらびが開かない・栞帳の枠の数 |
| boot/home-screen-guide-check.js | 開発部 | 押す所で 30 秒止まる |
| boot/ja-wrap-beat-*(screen・extra・multi・result・source・tutorial)・mode/rhythm-*(forced-rotation・multi-layout・song-detail-landscape-fit・song-row-fit・song-select・song-shop)・ui/rhythm-multi-assist-result-check.js | ビート部 | 320 幅で難易度の字が切れる・言葉の途中で折れる・一覧の字があふれる など |
| mode/rhythm-chart-v3-check.js | ビート部(判断) | seasons_of_a_little_plaza の4か所。公開中の譜面は作り直さない決まりと「新しい曲は例外に足さず譜面を直す」が当たる |
| mode/rhythm-audio-meter-autofix-check.js | ビート部 | 拍の自動の直しが人の決めた値へ直らない(既存の解析は作り直さない決まり) |
| boot/ja-wrap-lines-check.js | 助手部ココロ | 台詞が言葉の途中で折れる |
| boot/monsuc-story-wrap-check.js | 開発部 | モンサクの台詞が1件折れる |
| card/card-foe-style・card-pvp・card-qa-board・card-tour-home-browser-check.js | カード部 | 立ち絵の高さ・ビートPの増え方・句点が行頭・公式杯の記録 |
| mode/raid-jack-home-say-tap-check.js | 開発部 | 横画面で HOME の吹き出しが出ない |
| novel/xmas-novel-wrap-check.js・novel/xmas-text-wrap-browser-check.js | バトル部 | 事件簿の文が文節の途中で折れる |
| ranking/breeder-profile・power-ranking・profile-frame・profile-frame-unlock-browser-check.js | 開発部(**残す**) | ランキング・プロフィールの枠の選択画面に枠が並ばない など。ランキングの検査なので外さない |
