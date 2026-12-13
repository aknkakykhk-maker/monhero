# Android Chrome の途中終了・第2回調査（2026-12-13）

## 12月13日追試　レイド実戦とClaude側の修正との照合

以下は main 6430096（#9824）を基準にした追加調査。後に入った #9825の演奏画面の変更はこの測定に含めていない。初回調査は後段にそのまま残した。初回の14→43枚と8→8枚は参照の比較で、実メモリ削減の立証には使えない。

### レイド実戦を同じ起動で3回

main単体。tools/battle/raid-memory-compare.js の測定部を一時コピーで使用。Chromium 158.0.8127.0、Android 10 UA、707×739、DPR 2.63、タッチ、時計を12/13正午JSTに設定。Tone.js 14.8.49をローカル供給、外部APIはテスト応答。設定の検証入口から黒いサンタ段階5、毎戦自動、結果から戻って再挑戦。通常の入口や手動操作との違いがある。戦闘の演出フラグは変更なし。78-screen-raid-jack-debug.jsx 172、60-app.jsx 23462–23471、6916。3戦とも曲は melo_winter_fall で結果を確認。実機の途中終了は再現できていない。

再測定では --variants now --tier 5 --secs 180 --every 10 --dpr 2.63 --fights 3。上記の画面条件にし、各戦の前・開始・10秒ごと・結果の3秒後・最後の戻るから5秒後と30秒後に infraDump と Audio_.diagnose().keptAudioMB を記録する。単位は MiB。画像は描画プロセスの cc/image_memory、タイルは cc/tile_memory、音は保存中の録音の値。各列の合計は実使用量ではない。元の道具の「途中の山」はRSS列が取れないと先頭標本になるため使わず、全標本から列別に算出。

|場所|画像|タイル|音|
|---|---:|---:|---:|
|HOME|43|37|0|
|1戦目開始 → 結果（150秒）|63 → 92|38 → 42|5 → 9|
|2戦目開始 → 結果（59秒）|98 → 98|24 → 82|9 → 9|
|3戦目開始 → 80秒 → 結果（89秒）|104 → 104 → 32|23 → 78 → 38|9 → 9 → 9|
|検証入口に戻って5秒 → 30秒|32 → 32|7 → 5|9 → 9|

1、2戦目から戻った時点の画像は92、98。次の戦いに入るたびに約6増えたが、3戦目終盤で下がった。最後の結果の前から別のChromium試験も動いている。結果画面の処理で解放したか、ブラウザが空きを作ったかは判断できない。戻って曲名が空になっても音9が残ったが、連戦のたびに増えた形ではない。長い曲の分割再生中の領域はこの値で追えない。以上から戦闘の固有処理は変更しない。

### 作業の切り分け

- #9816 の足あと、#9820 の環境音解放、#9821 の助手ライフ、#9822 のiOS曲分割は main の処理を使う。ビートクエストの描画準備と第2段の共通管理は対象外。#9803 側から環境音の取得完了時の重複処理を撤回。開始済みの録音は loadingBuffers にある取得だけ待ち、場面終了時のAndroidの停止・切断は維持。
- [Claudeの8分比較](../crash-routes-2026-12-13/jiken.md) 6節では、画像の共通保持を全停止すると8分後の描画が693→1033 MB、絵の置き場が169→438 MBになった。#9803 初版の「事件簿の表示分だけ除外」と条件が違うので、下記の通り追加で比較した。
- [ビートの検証](../crash-routes-2026-12-13/beat.md) では、設定の試聴の取り合いは確認されたが、演奏開始直後の終了を説明できない。試聴を止める修正は独立した不具合への対応と考える。


### 事件簿の変更を分けて測り直した結果

本報告の末尾の台本を元に、10操作ごとの測定に tools/battle/raid-memory-compare.js の infraDump(browser) を追加。別コピーでビルドし同じ回の3条件を別々のChromiumで並行実行した。100回の送り操作を試み、残り20回分は放置。各回で行の進み方に小差あり。他の検査も動いており、異なる回の絶対値や待ち時間は比較しない。画像は cc/image_memory、音は keptAudioMB。いずれも MiB。10操作ごとの標本の最大を「最大」とする。実機GPUの使用量や描画プロセス全体ではない。

|条件|秒|最終行|画像 初回→60回→終了|画像 最大|音 終了|対象の画像リクエスト累計|
|---|---:|---|---|---:|---:|---:|
|1回目 main|183|1-2-4e|60 → 193 → 229|229|26|244|
|1回目 共通保持あり＋強制展開＋削除監視|182|1-2-4c|76 → 263 → 313|313|26|2|
|1回目 事件簿だけ共通保持から除外＋強制展開＋削除監視|179|1-2-4b|61 → 275 → 393|393|26|2|
|2回目 main|198|1-2-4d|85 → 222 → 247|247|26|251|
|2回目 共通保持あり＋読み込み完了待ち|198|1-2-4c|80 → 255 → 301|301|26|2|
|2回目 同左＋削除監視|197|1-2-4c|70 → 245 → 292|292|26|2|
|3回目 読み込み完了待ち|267|1-2-1|62 → 213 → 258|258|26|1|
|3回目 同左＋裏の画像取得を許可|262|1-1-10g|68 → 225 → 258|258|19|30|
|3回目 同左の基準＋先読み4枚を許可|257|1-2-1|78 → 206 → 246|246|26|2|

1回目は #9820 と競合しないよう音の処理を整理した版。強制展開は背景・表示中の img に decode を呼ぶ。削除監視は取り外された要素の src や背景を消す初版の処理。3番目は配信時だけ初版と同じく imageKeepAlive の fromImg と fromStyle で事件簿ホスト配下を除外。2回目の3番目は配信時だけ初版の React.useLayoutEffect の削除監視を戻した。差し替えは試験用HTTP応答だけで、検査や本体の生成物には書き込んでいない。

3回目は2回目の「読み込み完了待ち」を基準にした。2番目の試験案は20-market-notices-help.jsx の paused から mh-nv-open だけを外す。3番目の試験案は 79-screen-xmas-novel.jsx 3927 の条件から MH_LITE_FX だけを除き、Android の従来の先読みを許可。表示順の差があるので小差を効果と読まない。裏の画像取得の許可はキュー停止の条件を一つ外しただけで、全素材の取得を元通りに完走させた比較ではない。

**採否。** 1回目の事件簿だけ共通保持を切った案は、参照を減らせても画像の置き場が増えた。共通保持から外す変更を撤回。2回目の「読み込み完了待ち」を枝の検証案にした。画面の絵はReactの寿命に従い、準備用画像のsrcと読み込み待ちのイベントを解除する。共通枠の参照まで全消去する依頼とは差がある。削除監視で使用量の明確な改善が見られず、画面全体を監視して取り外した要素のsrcを直接書き換える処理も撤回。79-screen-xmas-novel.jsx 3944–3981 は新しい場面で load / error を最大900ms待つ。現在の場面の音と画像は並行して準備するため、ピークを時間で分離したとは言えない。画像の先読みと裏の素材準備は今回の依頼に従い休止する。既存の共通保持は再利用用で、先の行の読み込みとは別。

**このPRをそのままマージすることは勧めない。** 2回目の画像は同時測定の main より54 MiB多い。対象リクエストを減らせても、実際の画像の負荷や終了頻度が改善した証拠はない。3回とも比較中のページ終了なし。端末の終了原因と、#9774・#9784で悪化したかは未確定。#9803 の依頼コメントに対する匿名集計の返信は未確認。公開資料から発生率を出すことはできない。

### 検査の扱い

検証用コピーだけで #9824 と7部品の差分を合わせた。基点 2fe2add と比較して各ファイルに git merge-file を使い、衝突0、検証対象とバイト一致。#9825・#9826 はこの7部品の変更なし。検証用コピーで node tools/build.js 成功、git diff --check（7部品）成功。PRに生成物は含めない。

初版での node tools/run-checks.js --changed は環境切替時点で476本中457成功、6不合格、1時間切れ、12未完了。最新の検証案では --changed --plan が476本を選ぶことを確認し、中断・失敗項目を中心に個別に再検証した。全体の再合格を意味しない。検査内容と基準は変更していない。


音の対応表・残音・試聴停止・足あと・自動取得は個別合格。見返しは110件合格（最遅2223ms）。分岐検査は51,449経路を走査し、唯一のNGは台本と生成物の照合。検証コピーに不足していた main の arcs/ をそろえて同じ node tools/novel/xmas-novel-build.js --check を再実行し、一致を確認した。分岐検査全体は補完後に再実行していない。

中断した12本は個別に10本成功。xmas-text-wrap-browser-check.js は600秒で時間切れ。xmas-novel-page-speed-check.js は98回中91回が50ms超、中央値117msで不合格（基準は2割以下・40ms以下）。この測定だけでは変更による差と実行環境の負荷を分離できない。全検査合格・実機での解消は未確認。

---

## 初回の記録（fb76fd2 以前の試験案。現在の採否は冒頭を参照）

基準は main の 2fe2addb6765a768ce8d0faf5d41af39cbfd7032（#9797）。下のファイル名は monster-hero/src/parts/ のもの。行は「対処」を除きこの基準の行。コードの先端は 19849e007b266b978e74f0708838114fb2b91151。

## 記録から言える範囲

01:08 JST の端末は Android 10・Chrome 158・707×739・DPR 2.63。#9784 直後の版で起動30秒から75秒まで read、JS 約61 MB、要素 266→300、img 3→2、canvas 0。その次の記録がない。15秒ごとの標本なので落ちた時刻や原因そのものは分からない。以前の165〜465秒と今回1件だけで悪化の因果を決められない。24-crash-watch.jsx 54–72 は JS ヒープ、DOM の img と canvas の数値を記録する。別に作った Image、背景、音声の PCM、合成面の使用量はこの記録から読めない。

## 見立ての点検

1. **表示外の絵は実際に読み込む。** 79-screen-xmas-novel.jsx 3212–3247、3884–3902 は現在行から最大8行、終盤には次の場面の冒頭4行も調べて Image を作る。#9784 当時は12枚、#9797 で Android は4枚・明示的な decode なし、立ち絵も小さい版になった（1159付近）。ただし別に 20-market-notices-help.jsx 725–777 が文書全体の img とインラインの背景を見て最大300 URL の Image を保持する。これは再表示時に同じ絵を解き直す問題への既存対策。事件簿は次々に違う立ち絵を使うので、前の場面の絵もここに残る。上限があるため無限増加とは言えない。
2. **事件簿以外の先読みもある。** 60-app.jsx 5010–5044 と 20-market-notices-help.jsx 618–714 は牧場、ランキング用の顔、所有・未所有のモンスター等を順次取得する。低優先の列は明示的に decode しない。60-app.jsx 7195–7216 には染めた絵を準備する別の列もある。25-asset-cache.jsx 226–270、296–318 の自動取得は演奏中などを除外するが、事件簿は除外していない。ファイルを保存する通信とデコードは区別する。通信が落ちた原因という証拠はない。
3. **全場面の音の一括準備は確認できない。** 79-screen-xmas-novel.jsx 2428–2456、3494–3505、3710 は現在行の曲と場所の音を選ぶ。79-xmas-novel-se.jsx 783–828、874–900 は必要時に鳴らし、時計の2打は最初の使用時に取得する。14-audio.jsx 570–600、1280–1304 は効果音も共通の buffers に残す。曲用の整理（510–566）はこれらに適用されない。1584–1600、1649–1656、1746–1753 は前の環境音を止め、#9797 が1.4秒後に録音を解放するが、この時点で読込中なら削除を見送る。前の読込が遅れて終わると鳴らさずに残る経路がある。無音のまま全曲が鳴り続ける証拠はない。
4. **ビートとの共通点と違い。** 曲と試聴は同じ Web Audio の保存先を通る。ビートの選曲は 60-app.jsx 4179–4195 で選んだ1曲をループし、切替後に到着した再生器も止める。演奏は 30-rhythm-play.jsx 3271、3396、3446–3449。14-audio.jsx 903–911、977–1091 は Android の長い曲を分けて解く。短い曲は演奏停止後も保存先に残り得た（1242）。別経路のビート設定の試聴は 29-rhythm-screens.jsx 107、130、253 で await の間に閉じたり連打したりすると古い再生器を失う。事件簿は BGM に場所の録音を最大2層、時計や行の効果音を重ねる（14-audio.jsx 1610–1631）。発生率の差をこの違いで説明できるかは未確定。
5. **層が増えたとは断定できない。** 707×739×2.63²×4 は全面1枚あたり約13.8 MiB。実際のタイル・圧縮・重なり・再利用は別。79-screen-xmas-novel.jsx 15–17、58–66、933–936 と 79-screen-xmas-event.jsx 69–105 を突き合わせると雪に移動用の左40・上260 CSS px が付く一方、Android は無限アニメを止め、ノイズも非表示にしている。transform の動画層が増えた証拠はない。:has の評価も GPU の層数とは別の話。

## 対処（枝の行）

- 79-screen-xmas-novel.jsx 3927–3992、4170。Android は従来の先読みを起動しない。場面IDが替わったらその時点で表示する絵と曲・環境音の準備を待つ。読み込み中の表示は最長900ms。タイムアウト後も必要な素材は到着し次第使い、絵や音の失敗で進行を止めない。同じ場面の後の行で初めて必要になる絵・効果音はその行で取得する。全行分を初めに解くとピークが増えるので避けた。外れた画像の src と背景、準備用 Image の src を外す。20-market-notices-help.jsx 752–757 で Android の事件簿だけ共通保持から外す。ブラウザ自身のキャッシュの即時解放は保証できない。
- 79-screen-xmas-novel.jsx 3508–3541、3740–3750、14-audio.jsx 576–641、1336–1362、1649–1663、1718–1724、1819–1830、79-xmas-novel-se.jsx 875–915。場面終端と演出の一時的な無音を分けた。古い録音の取得を中止し、開始済みデコードの遅い結果が次の場面の参照を上書きしないようにした。前の環境音・録音SE・時計を停止して切断。Android では環境音の切替が早まり、前の残響は短くなる。同じ曲は継続し、替わる曲は従来のフェード後に未使用分を整理する。合成済みの短い音の余韻がすべて即時に消える保証はない。
- 20-market-notices-help.jsx 627–716、25-asset-cache.jsx 229–270、303–337、60-app.jsx 7199–7216、79-screen-xmas-novel.jsx 4545–4552。Android の事件簿中は裏の画像取得・染め準備と自動ダウンロードを休み、閉じてから再開。演奏準備・演奏中も画像の列を待たせる。既に始まった染め処理や手動ダウンロードは強制終了しない。見えている文字送り、選択肢の時計、現場面の音、保存、診断、既存のサーバー通信、進行中の裏周回は維持。「裏で何も」は不要な素材準備を対象にした。
- 79-screen-xmas-novel.jsx 15、68、1617–1633。静止した雪の移動用余白を戻し、背後は既存の開閉印で隠す。倒れた人の配置で400msごとに行っていた計測を Android では枠の交換と寸法変更で行う。
- 14-audio.jsx 769–803、1295、29-rhythm-screens.jsx 108、131、254–263。Android の試聴・演奏停止時に使用中の曲を除き整理。設定の試聴は端末を問わず、閉じた後や押し直し後に届いた古い再生器を停止する。再選曲時に読み直す場合がある。
- 台本、絵のファイル、文字、選択肢、判定、譜面、報酬、保存キーと形式、ランキング、送信、検査、ワークフローは変更しない。生成物はPRに含めない。

## 2分を超える比較

Linux headless Chromium 158.0.8127.0、Android 10 相当の UA、707×739、DPR 2.63、タッチ、ローカル HTTP。実機ではない。--force-gpu-mem-available-mb=96 は起動引数として渡した。実効上限の確認はできていない。外部のデータ送信はテスト応答、Tone.js はリポジトリ指定版をローカルで供給。通常の起動から HOME で openXmasNovel の検証入口を使用。レイド経由と異なる。最初から約1.05秒おきに100回クリックを試み、以後20回分は何も押さず待った。文字送りの状態で行に小差がある。両方とも別のコピーでビルド作業が重なる時間があった。速度比較には使わない。

前は #9797、後は cb93cf3（最終版との違いは事件簿から呼ばないビート設定の試聴修正、試聴停止で要求を無効にする行の順序とこの文書）。数は前 → 後。時刻は読む画面の初回測定からの秒。画像は Map に残る URL のうち story-、assistant、xmas、small-art に一致して自然幅があるものを重複除外。HOME 等の共通分を含む。容量は自然幅×自然高×4 の合計を MiB に丸めた**参考値**。使用中の GPU メモリ、実デコード済み総量、ブラウザのキャッシュ全体とは異なる。音は Audio_.diagnose().keptAudioMB で、チャンク・再生器だけの音・合成音は含まない。通信数は monsters、monster-icons、card-battle の配下の累計リクエストで、キャッシュ命中も数え得る。

|操作番号|秒|行ID|保持枚数|画像換算 MiB|音 MiB|対象の通信数|
|---:|---|---|---|---|---|---|
|0|0 → 0|0-1 → 0-1|14 → 8|34 → 14|19 → 0|0 → 0|
|20|23 → 23|0-16 → 0-17|24 → 8|70 → 14|0 → 0|55 → 0|
|40|45 → 45|0-32 → 0-33|31 → 8|96 → 14|0 → 0|85 → 0|
|60|68 → 67|OUT-1-2 → OUT-1-3|38 → 8|125 → 14|0 → 0|113 → 0|
|80|91 → 89|1-1-5h → 1-1-5i|42 → 8|138 → 14|19 → 19|136 → 0|
|100|115 → 115|1-2-4 → 1-2-2|43 → 8|144 → 14|26 → 26|168 → 2|
|120|137 → 137|1-2-4 → 1-2-2|43 → 8|144 → 14|26 → 26|198 → 2|

前後ともこの試行でクラッシュは再現できていない。先読み用 Map は前が4枚、後は全標本0枚。保持量の差は確認できるが、変更前でも同じ行で待つだけで際限なく増える結果ではない。表示中の img も加えた後の換算値は最大 19 MiB。現在の CSS 背景などが別にある。メモリ不足の解消や実機の完治を保証しない。

別の予備試行では、#9797 以前のコードへの途中パッチで70回目の標本の後に Chromium の page crash が1回発生。検査と重なったが原因不明。環境切替前でログは残っておらず、上の比較の成功例にも失敗例にも加えていない。

## クリスマス開幕とレイドの追加照合

**記録の読み分け。** 24-crash-watch.jsx 73–77、91–103、154–182 と 10-core.jsx 541–542 を照合。戦闘は BATTLE の raidJackA（レイド）または raidJackB（グランドスラム）。RAID_JACK はイベントの親で、read が読書、book が本の別画面、raid が挑戦前の一覧、event が物語やボーナスなど。79-screen-xmas-event.jsx 500–503、561–575 と 79-screen-raid-jack.jsx 486 も一致。以前の CRASH-DATA.md 26行の「レイドの戦い」は訂正が必要。12/11〜12 の Android 10件のうち親画面5件。うち2件は要素266〜322・画像2〜3で今回の読書に近いが、層の印がなく特定できない。残りの親画面3件には足あとがない。ほかは選曲等3件、プロフィールと市場各1件。PCの演奏1件は別扱い。これとは別に12/8の crash-hunt-2026-12-08/REPORT.md 3–4、14–23行にレイド実戦の申告と手動・自動各10分の比較がある。12/10の報告冒頭にも戦闘の申告がある。

端末の前回の終了状態から次回起動時に判定して送る。破棄印、未送信、古い版、通常の終了を誤検出する可能性がある。crash_reports.sql 1–4、21–28 行のとおりゲームからは書き込み専用。公開の書き写しは全件を網羅しない。起動数や各画面で遊んだ総時間がないので、件数から発生率は計算できない。

**追加試験。** 基準版、上と同じ Chromium 条件。下表のみ、画像は種類の限定を外してすべての Map 内の読込済み Image を URL ごとに集計。見えている img の数とは別。各経路1回、検査と同時実行、実サーバーへの送信なし。

|試験と経路|保持枚数|画像換算 MiB|音 MiB|
|---|---|---|---|
|11/28 09:30 と12:30に時計を合わせ別々に起動、HOME表示から6.5秒待機|19 → 21|23 → 24|0 → 0|
|開催中 HOME → 物語タブ → レイドタブ → 約36秒待機|17 → 20 → 21 → 21|24 → 37 → 42 → 42|0 → 0 → 0 → 0|
|別起動で tools/battle/raid-memory-compare.js の検証入口からクリスマス段階5を自動戦闘。約20秒ごと、最後は結果画面|50 → 60 → 65 → 71 → 73 → 73 → 74|44 → 56 → 58 → 59 → 64 → 64 → 65|5 → 9 → 9 → 9 → 9 → 9 → 9|

開幕で既定の背景・曲が切り替わる（13-bgm-and-rhythm-settings.jsx 1609–1625、1652–1667、60-app.jsx 6927）。HOMEだけの差はこの標本では小さい。イベントでは山道と雪崖が各1536×1024で計12 MiB相当（79-screen-xmas-event.jsx 14、234、358、543）。レイドタブでも両方が残り、985×1347の黒サンタが加わる。物語タブを経るだけで、直接読書を開いた比較より事前の保持が増え得る。レイドタブ待機中は対象3ディレクトリへのリクエスト累計が23→66件、戦闘側は開始から計81件。いずれも表示用を含み、全部を不要とみなせない。戦闘は音が早い段階で横ばいになり、画像は後半に増え方が緩んだ。終了は再現できていない。従来の共通保持は同じ絵を何度も解く負荷を抑える役割もあり、今回レイドの戦闘演出や保持設定は変更していない。実機では読書前にレイドを通る場合と通らない場合、戦闘単独、連戦を別々に測る必要がある。

## 検査と残件

- 検証は使い捨ての別コピーで実施。PRの7部品は手元とバイト一致。git diff --check は成功。事件簿の xmas-novel-sound-leftover-check.js と xmas-novel-sound-map-check.js は単独でも成功。
- 遅延試験では Chromium 上で room の nv-amb-draft.mp3 を1秒遅らせ、120msで場面を終了して fire に変更。開始前は音0件、切替後は fire 1件（9 MiB）、1.3秒後も fire 1件（9 MiB）、終了後は none 0件（0 MiB）。ページエラー0件。
- 設定の試聴は変更後の関数を切り出し、停止を記録する模擬再生器で検査。連打2件の逆順完了、閉じた時点での停止、閉じた後の遅延完了で3件とも停止し、最後の参照は null。全曲の実演奏・端末スピーカーでの聴感は未確認。
- 未確認は実機の落ち方、GPU 常駐量、全分岐、iPhone と iPad、ビートの長時間連続演奏。実機では同じセーブ位置でレイド経由と単独起動をそれぞれ試し、以前の最長465秒を超えるまで続ける。閉じてからの再開、選曲連打、回転、無音演出、時計、同曲継続も確認する。
- 変更後に約180ms間隔で別途210回送りを試み、対象の画像リクエストを URL 付きで再計測した。2件は images/monsters/snegurochka.png と images/monsters/mocchi.png。79-xmas-novel-engine.jsx 33–34 のイチーカともちまるに一致する。全種類の通信がゼロという意味ではない。
- 最終7部品で node tools/build.js 成功（終了0）。node tools/run-checks.js --changed は検証用コピーで実行。Chromium の実行パスを手元の Chromium 158 に合わせ、TONE_JS に既存依存の Tone.js を指定。検査本体、選択、閾値は変更していない。実行結果は PR 本文に記載。

## 再測定

各版の独立コピーで tools の依存関係を用意する。部品変更版では node tools/build.js を先に行う。下記は tools/novel/xmas-novel-page-speed-check.js の起動部分を使った計測専用例。実測から未使用の宣言を除き、配信をループバックとゲーム配下に限定した。リポジトリ直下で標準入力から実行できる。CHROME には Chromium の実行ファイルを指定する。既存の検査とは別に動かす。

出力順は操作番号、秒、通信数、配列（場面、行、保持枚数、画像換算、表示imgを含む換算、先読み枚数、音、音の個数、音有効、Tone有無）。末尾はページエラーの一覧。

```bash
node <<'JS'
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(process.cwd(), 'tools/boot/quiet-boot-seed'));
const ROOT = process.cwd();
const PORT = Number(process.env.PORT || 8973);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(path.join(ROOT,"monster-hero")+path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, "127.0.0.1", () => r(s)); });

(async () => {
  const {chromium}=require(path.join(ROOT,"tools/node_modules/playwright"));
  const server = await serve();
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args:['--force-gpu-mem-available-mb=96'] });
  try {
    const ctx = await browser.newContext({ viewport: { width:707,height:739 }, hasTouch: true, isMobile: true, deviceScaleFactor:2.63,userAgent:'Mozilla/5.0 (Linux; Android 10) AppleWebKit/537.36 Chrome/158.0.0.0 Mobile Safari/537.36' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    // 開催中(11/28 12:00)に時計をずらす
    await page.addInitScript({ content: `(() => { const off = Date.parse('2026-11-28T12:00:00+09:00') - Date.now(); const RD = Date;
      class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
      D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` });
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());

    let extra=0,reading=false;
    page.on('crash',()=>console.error('crash'));
    page.on('request',r=>{if(reading && /\/(monsters|monster-icons|card-battle)\//.test(r.url()))extra++});
    await page.route(/cdnjs.*Tone.js/,r=>r.fulfill({path:path.resolve('tools/node_modules/tone/build/Tone.js'),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
    await page.addInitScript(()=>{
      const orig=Map.prototype.set, refs=new Set(), seen=new WeakSet();
      Map.prototype.set=function(k,v){
        if(v instanceof HTMLImageElement && typeof k==='string' && !seen.has(this)){
          seen.add(this); refs.add(new WeakRef(this));
        }
        return orig.call(this,k,v);
      };
      window.measureNV=()=>{
        const byURL=new Map(), root=document.querySelector('[data-xmas-novel="read"]');
        const add=im=>{if(im?.src && im.naturalWidth)byURL.set(im.src,im)};
        for(const ref of refs){
          const m=ref.deref();
          if(m)for(const im of m.values())if(im?.src && /story-|assistant|xmas|small-art/.test(im.src))add(im);
        }
        const mib=()=>Math.round([...byURL.values()].reduce((s,b)=>s+b.naturalWidth*b.naturalHeight*4,0)/1048576);
        const held=[byURL.size,mib()];
        root.querySelectorAll('img').forEach(add);
        const a=Audio_.diagnose();
        return [root.dataset.scene,root.dataset.row,...held,mib(),xmasNovelWarmed.size,a.keptAudioMB,a.bufferCount,a.enabled,!!window.Tone];
      };
    });
    await page.goto(`http://127.0.0.1:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });

await page.evaluate(()=>openXmasNovel({force:true,playerName:'テスト'}));
await page.locator('[data-xmas-novel-new]').click({timeout:15000});
await page.waitForTimeout(1500);
reading=true;
const start=Date.now();
for(let i=0;i<=120;i++){
 if(i%10===0)console.log(i,Math.round((Date.now()-start)/1000),extra,JSON.stringify(await page.evaluate(()=>window.measureNV())));
 if(i<100)await page.evaluate(()=>{const e=document.querySelector('[data-xmas-novel-decide]:not([disabled])')||document.querySelector('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]')||document.querySelector('[data-xmas-novel-card]')||document.querySelector('.mh-nv-stage');e?.click()});
 await page.waitForTimeout(1050)
}
console.log(errors);
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)})
JS
```
