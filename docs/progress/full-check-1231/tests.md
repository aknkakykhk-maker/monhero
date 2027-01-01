# 通った検査・止まった検査と未確認の範囲

[一覧](README.md)　[画面ごとの大きさ](screens.md)　[各回の重さ](runs.md)

## 変更した組の先端での検査

下の表は、下書きごとに `node tools/ctx.js gate` を確認し、`node tools/run-checks.js --changed --parallel 2` を手元で動かした結果。手元の変更分の一括検査は15分を上限にしており、時間内の通過本数を完走とは数えていない。途中で止めた検査の続きや個別のやり直しは本数に含めない。GitHubで実行したものは別の列に記した。

|組|下書き|手元で通過|手元の失敗・時間切れ|確認し直したこと|GitHubの検査|
|--:|---|--:|---|---|---|
|2|[#11376](https://github.com/aknkakykhk-maker/monhero/pull/11376)・[5f807c26](https://github.com/aknkakykhk-maker/monhero/commit/5f807c262f4aa9edf4b03f12d46b1e9e1dde6873)|139|確定分に失敗なし。残りは15分で終了|追加した結果欄は16通り。`ui/count-guard-browser-check` は個別のやり直しで通過。|[実行記録](https://github.com/aknkakykhk-maker/monhero/actions/runs/53060712903) 13ジョブ通過。|
|3|[#11388](https://github.com/aknkakykhk-maker/monhero/pull/11388)・[c940f288](https://github.com/aknkakykhk-maker/monhero/commit/c940f288bd3e70cb7d334ed8f616fdf77e1a3a8d)|358|確定分に失敗なし。残りは15分で終了|訪問先と名前が収まることを既存の検査に追加。|[実行記録](https://github.com/aknkakykhk-maker/monhero/actions/runs/53051975870) 13ジョブ通過。|
|4|[#11374](https://github.com/aknkakykhk-maker/monhero/pull/11374)・[7ff5a644](https://github.com/aknkakykhk-maker/monhero/commit/7ff5a64431d3251066b41e66b2731ce6e716f471)|287|`render-error-check`。残りは15分で終了|`render-error-check` は単独で通過。|[実行記録](https://github.com/aknkakykhk-maker/monhero/actions/runs/53017973721) 13ジョブ通過。`mode/beat-quest-short-field-check` と `mode/beat-quest-trip-check` が時間切れ。失敗した組を再実行。|
|5|[#11386](https://github.com/aknkakykhk-maker/monhero/pull/11386)・[b9202b2e](https://github.com/aknkakykhk-maker/monhero/commit/b9202b2e7843ae1e0f4b47925e3813934feb041b)|267|`render-error-check`。残りは15分で終了|`render-error-check` は単独で通過。初回の `rules-index-check` は文書を同じ版から読み込み通過。|神殿の追加後は実行記録なし。追加前の [6509fed2](https://github.com/aknkakykhk-maker/monhero/actions/runs/53033593061) が通過。|
|6|[#11387](https://github.com/aknkakykhk-maker/monhero/pull/11387)・[4a1df8d5](https://github.com/aknkakykhk-maker/monhero/commit/4a1df8d5ecfe9dbcbdbbc51abb138c0aba007530)|405|`team/decision-lock-check`。残りは15分で終了|作業用フォルダに規則検査が読む説明書を同じ版から追加。`team/decision-lock-check` を単独で実行して68件通過。曲選びの実測は下記。|[実行記録](https://github.com/aknkakykhk-maker/monhero/actions/runs/53044960752) 13ジョブ通過。|
|7|[#11393](https://github.com/aknkakykhk-maker/monhero/pull/11393)・[19c644ab](https://github.com/aknkakykhk-maker/monhero/commit/19c644abc20adf4c96e6ad25983b1515225cc00e)|425|確定分に失敗なし。残りは15分で終了|タイトルの画像待ち、旅の絵と音を別に検査。|[実行記録](https://github.com/aknkakykhk-maker/monhero/actions/runs/53095602960) 一覧を作った時点で検査中。|
|9|[#11377](https://github.com/aknkakykhk-maker/monhero/pull/11377)・[9d23e197](https://github.com/aknkakykhk-maker/monhero/commit/9d23e1976c444d6e62347857ff414f6a66d2b115)|109|`image/art-source-fidelity-check`。残りは15分で終了|`image/art-source-fidelity-check` は原画4枚を作業用フォルダにも読み込み、単独で通過。|[実行記録](https://github.com/aknkakykhk-maker/monhero/actions/runs/53008110049) 13ジョブ通過。|

1組の写真とこの一覧は同じ下書きに入れた。この文書を含む先端での一括検査、ビルド、GitHubの結果はその下書きの本文を参照。7組、8組の保護対象は変更していない。

## 先に提出した分と、点検中に入った更新の照合

別の方が取りまとめた [#11390](https://github.com/aknkakykhk-maker/monhero/pull/11390) が main に入り、[その時点](https://github.com/aknkakykhk-maker/monhero/commit/7a98e99bf7d7ab6746287dfeac17932534d6c9c6) と先に提出した6組の変更を比べた。比較写真は同じファイルか照合した。複数の組で直したファイルは追加行が含まれるかを調べた。下表はその時点での記録で、実際の公開状態は確認していない。

|組|下書きで提出した先|写真を含む記録の一致|修正の照合|
|--:|---|--:|---|
|2|[#11376](https://github.com/aknkakykhk-maker/monhero/pull/11376)|57件|写真と記録が一致。コードと検査はファイルまたは追加行が一致。|
|3|[#11388](https://github.com/aknkakykhk-maker/monhero/pull/11388)|181件|写真と記録が一致。コードと検査はファイルまたは追加行が一致。|
|4|[#11374](https://github.com/aknkakykhk-maker/monhero/pull/11374)|49件|写真と記録が一致。コードと検査はファイルまたは追加行が一致。|
|5|[#11386](https://github.com/aknkakykhk-maker/monhero/pull/11386)|78件|追加前の版まで。お布施・強化・魂格特性の表示修正、比較写真78枚と説明がこの時点で未反映。|
|6|[#11387](https://github.com/aknkakykhk-maker/monhero/pull/11387)|7件|写真と記録が一致。コードと検査はファイルまたは追加行が一致。|
|9|[#11377](https://github.com/aknkakykhk-maker/monhero/pull/11377)|67件|写真と記録が一致。コードと検査はファイルまたは追加行が一致。|

その後、別の方の [#11392](https://github.com/aknkakykhk-maker/monhero/pull/11392) で5組の追加分も入った。[この時点](https://github.com/aknkakykhk-maker/monhero/commit/3338ce4d73f8b3d178ceb29159f45e8e96b88f24)で、[#11386](https://github.com/aknkakykhk-maker/monhero/pull/11386) の写真と記録157件がすべて一致した。お布施・強化・魂格特性の修正も確認した。更新履歴だけはブリーダーP交換所の項目にまとめられ、文章が一部変わった。

この点検の担当が行った操作は、各組の作業枝への送信と下書きの提出まで。ほかの作業との統合、公開、main への送信、強制送信は行っていない。

## 全体を通した手元の個別検査

手元のビルドを使い、ブラウザから本番への通信を止めた。検査で必要な音源ライブラリは同じ版を手元から渡した。元の写真巡回や動作試験の途中で直した箇所と、その後に別の方が変更した箇所がある。すべてが同じ時点の画面という意味ではない。

- 最初の27本で通った16本は `boot-flow-check`、`boot/gift-login-check`、`boot/mission-gift-badge-check`、`boot/legacy-save-boot-check`、`boot/cloud-save-check`、`battle/battle-menu-browser-check`、`mode/skip-ticket-check`、`battle/auto-run-browser-check`、`assistant/assistant-peer-check`、`assistant/dra-tone-check`、`mode/rhythm-assistant-session-check`、`mode/rhythm-assistant-session-sheet-check`、`mode/beat-quest-items-check`、`mode/beat-quest-rush-check`、`mode/beat-quest-ch1-unlocks-check`、`success/monsuc-rank-check`。

|最初に通らなかった検査|最初の結果|その後|
|---|---|---|
|`friends/friends-screen-check`|時間切れ|再確認できず|
|`friends/friends-frame-fit-check`|失敗|再確認できず|
|`assistant/assistant-life-friend-browser-check`|時間切れ|再確認できず|
|`assistant/assistant-life-furn-browser-check`|時間切れ|再確認できず|
|`assistant/assistant-life-roomedit-browser-check`|失敗|再確認できず|
|`masu/fusion-animation-browser-check`|失敗|再確認できず|
|`image/dye-switch-flicker-check`|失敗|再確認できず|
|`mode/rhythm-singularity-check`|時間切れ|再確認できず|
|`mode/rhythm-dungeon-browser-check`|失敗|再確認できず|
|`mode/rhythm-dungeon-v2-browser-check`|時間切れ|再確認できず|
|`success/success-sim-check`|時間切れ|再確認できず|

## 変更箇所を中心に確認したこと

- 2組は `skip-ticket-check`、`quick-difficulty-unlock-check`、`quick-extreme-render-check`、`pro-pick-room-check` と `ui/count-guard-browser-check` が通過。手元の最初の `render-error-check`、`build.js --check`、`audio/tactics-bgm-check` は必要な原画をそろえたあとビルドし直し、個別に通過。
- 3組は `assistant/assistant-life-friend-browser-check`、`assistant/assistant-life-friend-check`、`friends/friends-frame-fit-check`、`friends/alf-masmon-view-browser-check`、`battle/xmas-flow-browser-check`、`battle/xmas-raid-compact-browser-check`、`changelog/changelog-group-check`、`changelog/same-day-genre-check`、`changelog/changelog-id-stable-check`、`changelog/player-words-check` が通過。
- 4組は `assistant/life-profile-faces-check`、`assistant/assistant-peer-check`、`assistant/peer-lines-variety-check`、`assistant/mua-tone-check`、`assistant/dra-tone-check`、`assistant/kiki-tone-check` が通過。`boot/event-replay-tap-check` は接続先を手元にして再確認。`assistant/peer-lines-variety-check --all` の指摘は[口調の記録](voice.md)に分けた。
- 5組は `run/auto-settings-leave-check`、`assistant/quick-guide-check`、`run/auto-quick-run-settings-browser-check`、`masu/monster-detail-actions-check`、`masu/offering-check`、`market/frame-shop-check`、`help-guide-check`、`layout-consistency-check`、`changelog/changelog-group-check`、`changelog/same-day-genre-check`、`changelog/changelog-id-stable-check`、`changelog/player-words-check` が通過。案内の文と折り返しを見直す前の `assistant/quick-guide-check` の指摘、文字を広げたときの選択中のずれも再確認した。
- 6組は `mode/rhythm-song-art-zoom-check`、`mode/rhythm-song-title-fit-check`、`mode/rhythm-song-row-fit-check`、`render-error-check` が通過。ジャケットの拡大は最初に曲数を読めなかった回があり、単独で再実行。
- 9組は `mode/extreme-rule-detail-browser-check`、`changelog/changelog-group-check` の再実行と `help-guide-check`、`mode/ultimate-card-layout-check`、`mode/infinity-rules-check` が通過。

### 助手選び、HOME、ログイン、お知らせ、思い出

- 1組の一括検査で `mode/raid-jack-story-check` が失敗。同じように画面を切り出す `boot/event-replay-check` も、せりふを収める部品を読み込めずに止まった。題と同じく、せりふにもゲーム本体の部品を使うようにした。単独で再検査し、順に63・60項目が通過。画像や文字を測る処理はブラウザで行い、静的な台本検査では描画前の処理を使わない。押し位置の検査も同じ方法で部品を読み込む。

- 助手の紹介は7人分を7種類の画面・文字100%、125%、140%で描いた（147通り）。紹介文の字が途中で折れたものは19か所から0か所。仲良し度の説明は下へ送って確認した。
- ログインは7日分の17品を10種類の画面・文字3段階で比べた。延べ510品のうち「トレーニン／グ」「ポイン／ト」など不自然な切れ目は17か所から0か所。「ブリーダー／経験値」のように意味のある所で行が分かれる例は残した。前年の記事は既読にして日付と遊びの名前を測った。
- 思い出のせりふを改行する検査 `boot/ja-wrap-word-check --compare origin/main` は53,439例で「笑」だけが行の頭に残る1件から0件に。`boot/ja-wrap-lines-check`、`assistant/assistant-select-render-check` も通過。文末の「笑」や絵文字だけを次のページに送らない検査を足した `boot/story-chunk-wrap-check` は、修正前に3件失敗し、修正後は通過。
- `ui/story-zone-rotation-check`、`boot/story-sheet-buttons-browser-check`、`boot/story-stage-landscape-browser-check`、`boot/story-monsters-browser-check`、`boot/card-battle-intro-story-browser-check` は、せりふの下端とページを直した時点で通過。最後に行の区切りも調整し、ビルド・照合、`boot/story-chunk-wrap-check` と回想を再検査。文字が下に隠れる例は18通りで11から0。320×568の文字140%で同じ66か所を比べ、1字だけの行は7から0。別々のページになっていた「まじでエモくない？」「笑」も1つに収まり、次のせりふへ進めた。[撮り比べ](01/README.md)。
- HOMEとログインは最初の14本のうち9本が通った。通過は `ui/home-refresh-layout-check`、`ui/home-refresh-life-layout-check`、`boot/login-day-and-link-check`、`boot/home-notice-browser-check`、`boot/home-screen-guide-check`、`run/expedition-landscape-fit-check`、`changelog/type-badge-check`、`boot/changelog-order-check`、`browser/home-peer-sign-spot-check`。
- 初回は `home-layout-check` のHOMEの押し位置、`ui/home-refresh-casebook-check` の「一覧へ」、`boot/login-bonus-fit-check` の844×390・2日目の「ギフトを確認」、`run/expedition-chip-check` の遠征、`browser/home-peer-mark-check` のタブレットで会話を見た印が通らなかった。画面の上に案内が出ていた例、時間切れ、表示待ちの間に結果を読み取った例があった。ビルドした版で、同時に別のブラウザの検査をせず5本を順に再実行し、すべて通過。配置158項目、ログイン45項目、遠征32項目、会話の印29項目を含む。

### スキップのダイヤと残り枚数

- 「チケット・序」を選び、「いいえ」で一度戻ってから「はい」で1枚使った。文字の通常表示と140%で、使った数が1、残りが2、クイックに戻れるところまで確認。
- 390×844・320×568・844×390・568×320と文字2通り、実際の結果と桁数を増やした表示例の計16通り。変更前は7通りでダイヤが2行以上になった。変更後は「ダイヤ」「残り」「使いました」の語の途中で折れたり、上下の数字が重なったりしたものは0通り。
- 追加後に `mode/skip-ticket-check`、`boot/count-input-check`、`changelog/type-badge-check` が通った。
- `ui/count-guard-browser-check` は、最初の追加検査で虹のプシュケーの0入力を続けて押す項目が1回失敗。コードと検査の内容をそのままにして別に実行すると全項目通過した。負荷も含め、1回目との差の原因は確定していない。
- 難易度と次の窓の選び方で進行用の道具が止まった箇所は、下の「ソロ・WAVEの続き」に分けた。

### ソロ・WAVEの続き

「ピクシー」を選び、試験用の指でカード、供モン、置き場所を選んだ。AUTOは別の回で180秒経過時点を記録した。終わりまで戦い切った記録ではない。

|大きさ|手で戦った数|抜けたWAVE|手で進めた所|AUTOで進めた所|
|---|---:|---:|---|---|
|390×844|15|5|WAVE 6・3ターン目|WAVE 5・5ターン目|
|320×568|15|7|WAVE 8・3ターン目|WAVE 6・2ターン目|
|844×390|12|6|WAVE 7・1ターン目|WAVE 10・2ターン目|
|390×844 文字140%|15|8|WAVE 9・3ターン目|WAVE 5・3ターン目|

横では手前の難易度札を押したり、勇者モンの詳細の下のボタンが見えないまま選ぼうとしたりして、最初の操作で止まった。対象の札を中央に寄せ、詳細を下まで送り「勇者モンに選ぶ」を押すと戦闘に入れた。供モンの場所決めでも配置できる枠を選び直すと進んだ。文字を大きくした回でも同じ操作を試した。最初の停止だけで「押しても進めない」と数えなかった。

390×844で手動の回にフレンドの応答を8秒待って打ち切る記録が1件あった。外部通信を止めた試験で、戦闘は続いた。

[そのときの写真](solo.md)

### フレンドの家と申請のお知らせ

- `assistant/assistant-life-friend-bond-browser-check` は途中の案で、667×375の下の欄が54pxはみ出した。右欄の余白を直した後に106項目が通った。`assistant/assistant-life-friend-browser-check` は253項目が通った。
- `friends/friends-screen-check` は、年明けの「あとで引く」に対応する前に4項目が失敗。おみくじを閉じると64項目が通ったが、写真上はまだ申請を押せなかった。「あとで」を画面から押すように改めると、手前のアドバイスの「閉じる」がタップを受け取るため5秒で失敗した。
- 修正後は、手前に別の案内がなく、申請の「あとで」を押せた。申請が残った間の件数と、承認すると消えることを含め、65項目が通過。
- 最新の土台に合わせた後にも `friends/friends-screen-check` の65項目が通った。`changelog/type-badge-check` は同じ検査を2か所から同時に始めて1本が待ち受け口の使用中で起動できなかった。同じ先端で起動した方は全項目通過。

手元の3人用の部屋で205個の譜面を通した際、4番目のレーンの長押しが途中で切れる候補が1件あった。結果を開いて退出できた。試験用の入力時刻と実際の押し方による差は再確認できていない。[結果と写真](friends.md#3人で演奏したときの長押し)。

### 神殿・お布施・強化

- 文字の大きさを通常と140%にして、お布施20通り、通常強化・超越強化・オート強化・魂格特性40通りを比較。題・ボタン・特性の文字が枠から2pxを超えて出るものは40通り中16通りから0通りになった。魂格特性は画面の末尾へ動かし、押せる状態かどうかと説明を読めた。
- 「ダイヤ指定」で「+100,000」を押す、入力を空にする、レベル指定と転生を開く、3画面で最後まで送る操作を、文字140%の390×844・320×568・844×390・568×320で確認。途中で、2列の画面でも下のボタンと同じ列として位置を比較していたため、画面を送れないと判断した例があった。左右の位置を見直し、実際に末尾まで動かした。
- 同じ版でビルドと照合、`masu/offering-check`、`masu/number-input-check`、`masu/auto-enhance-browser-check`、`masu/auto-enhance-check`、`masu/direct-enhance-input-check`、`masu/masu-enhance-layer-check`、`masu/soul-crystal-browser-check`、`masu/soul-rank-step5a-check`、`ui/count-guard-browser-check`、`ui/refresh-sideways-check`、`changelog/type-badge-check` が通った。

### 曲選びの入り口

`mode/rhythm-song-select-check` の初回は、曲選びを置いた直後に一覧を0曲と読み、曲数・ジャケット・欄の分離・スクロール・難易度・ノーツ数・自己ベスト・決定とランダムの8項目で失敗した。同じ版の[土台](https://github.com/aknkakykhk-maker/monhero/commit/5edad8facfce1a7662463b25ccf180cb4a3ca3ae)と変更後を順に実行し直すと、どちらも試験用の曲を含む99曲が並び、57項目が通った。待ち時間、検査の内容、対象の曲数は変えていない。失敗の原因が読み込みの遅れだけかは未確定。

`mode/rhythm-song-title-fit-check` は標準の89曲、8通りの大きさや向きで各161か所を確認。`mode/rhythm-song-row-fit-check` は縦2・横3・ゲーム内回転2の計7通りに通常と幅広の字を組み合わせて比較した。

### ビートクエストの題、案内、戦い

- 手元でビルドし、`node tools/build.js --check` で照合。題の絵が届く、遅れる、1枚が届かないとき、いったん戻る操作を分けて確認した。止め絵の間の描き直しは5条件で約2秒に27～97回から0回。絵と曲を最後まで流す検査は `mode/beat-quest-title-sound-check` の初回で音量が−53.2dBと小さくて失敗し、単独での再試行は−47.1dBで通った。実際の端末の音量と聞こえ方は未確認。
- `mode/beat-quest-opening-check`、`mode/beat-quest-trip-guide-check`、`mode/beat-quest-slots-check`、`mode/beat-quest-slots-worn-check`、`changelog/type-badge-check`、`mode/beat-quest-short-field-check`（4サイズで各48通り）、`mode/beat-quest-trip-check` が通過。周回の検査は以前に2回、「続きから」を20秒待って時間切れになった。単独で再実行して通り、その後の再検査でも修行・周回・週のボス・ラッシュの結果まで通過。
- `mode/beat-quest-guide-place-check`、`mode/beat-quest-play-name-fit-check`、`mode/beat-quest-loot-record-check` も通過。最新の武器が入った版で、第5話の技の選択と決定、「ガッツをためる」から技に戻す操作を含め34通り撮影。技とランクの重なりは延べ29か所、敵の名前の不自然な改行は2か所から、ともに0か所になった。
- 画面の向きを条件ごとに戻し、文字の通常・125%・140%、持ち物の空きあり・満杯、回転を含む64通りを比べた。戦利品の下のボタンの文字が出るのは24通りから0通り、題や説明と案内の重なりは58通りから0通り。3枚とも中央が押せる。320×568の文字140%で続けて回すと、案内を閉じなくても一度消える場合があり、このときは向きを戻さずに案内を出し直して調べた。
- `mode/beat-quest-guide-place-check` に満杯の横844と縦320を追加。縦320の拡大時は修正前に失敗し、修正後は14項目通過。`mode/beat-quest-word-fit-check` も通過。
- 同時実行時、`mode/beat-quest-name-fit-check` と `mode/beat-quest-tech-name-fit-check` は戦い・拠点の表示を20秒・30秒待って時間切れ。`mode/beat-quest-loot-fit-check` では回転時の長い品の説明と、連打後に選択画面に残る検査、続く戦闘の参照で3件失敗した。1本ずつ実行し直すと順に10・12・147項目が通った。待ち時間や判定は変えていない。負荷や端末によって起きる可能性は残る。
- ラッシュは `mode/beat-quest-rush-check` が通った。撮影用の `mode/beat-quest-rush-shots` では320×568で一時停止と途中終了まで進み、記録の照合で不一致。ほかの2サイズは待ち時間切れ。完走時の結果は見ていない。
- ダンジョンは `mode/rhythm-dungeon-browser-check` で、強化、帰還、踏破の効果音を1回ずつ鳴らす検査が失敗。`mode/rhythm-dungeon-v2-browser-check` は一部の場面を確認し、時間切れ。端末での実際の音は未確認。
- 装備と隊の道具、修行のほかの大きさでの到達点と、検査の想定が合わなかった所は[研究所・修行・ラッシュの記録](quest.md#研究所の付け替えと隊の道具)を参照。

### 端末内のデータと模擬通信

ゲームの画面から試した引き継ぎや再開の別に、次の11本も通過。いずれも手元で保存先を分離した。サーバーの返事が必要な検査では、試験用の相手やデータを使った。実際のアカウント、ほかの人との通信、クラウド上の保存は確認範囲に含まない。

|検査|結果|
|---|---|
|`boot/other-tab-cloud-lost-check`|19項目。2つの窓の片方だけで遊んだ後の案内、読み直し、連携が切れたときの窓を確認。|
|`card/card-shop-two-tabs-browser-check`|12項目。2つの窓での購入と、読み直した後の表示を確認。|
|`battle/raid-result-offline-browser-check`|7項目。返答を止めた状態でも結果が開いた。送信が終わった後に記録は1つだった。|
|`boot/after-network-save-check`|8項目。通信中に別の操作が入った場合と、通信に失敗した場合を確認。|
|`boot/cloud-kept-restore-check`|13項目。手元の控えの一覧、確認の文、失敗時と復元後の記録を確認。最初の写真は手前に起動時の案内が残った。案内を先に閉じて、タップでも同じ13項目が通過。|
|`boot/restore-first-timer-marks-check`|26項目。引き継いだ後に初めての案内や配布の記録が残るかを確認。|
|`boot/restore-migration-marks-check`|23項目。控えから戻した編成や育成内容、始めた日、プレイ時間を確認。|
|`boot/legacy-save-boot-check`|10項目。過去のセーブデータから起動して、育成が引き継がれることを確認。|
|`boot/save-keys-check`|保存データの一覧と照合。|
|`boot/save-state-pairing-check`|保存した後の画面に反映する処理を照合。|
|`boot/save-unreadable-check`|端末内の記録を読めない場合の処理を確認。|

## 確かめられなかったこと

- 本物の相手との対戦・訪問・ギフト、実際の支払い、クラウドへの引き継ぎ、順位への反映は実行していない。復元、通信を止めたとき、2つの窓の範囲は[保存と通信の記録](resume.md)に記した。
- 手元の Chromium は実機と文字の出方や動作速度が違う。切り欠き、指の届き方、音ずれ、発熱、長時間遊んだ後のメモリ、すべての分岐と会話の組み合わせは未確認。
