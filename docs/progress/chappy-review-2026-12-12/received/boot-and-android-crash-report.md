# 起動の重さと Android で落ちる件｜2026年12月12日

対象は [main の調査時点](https://github.com/aknkakykhk-maker/monhero/commit/e97236c4de15bb2f4c816631e5c86e5ad5b22522)、本体の版は [index.html L102–106](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L102-L106) 。コードと提供された11件を照合した。iPhoneホーム画面版の時間、Android実機の使用量、Chromeの終了理由、本番に出た版と各記録の一致は未確認。以下の順位は検証する順。ゲームの変更はしていない。

| 困りごと | 判断 | 最初の比較 |
|---|---|---|
| 起動 | 初回表示の前に画面用のスタイルを待ち、開始ボタンまでに計約32.15 MBのJSを扱う。保存済みでも仕事が残る | 暗い時間とゲージ表示後を分け、同じ本体を固定URLで読む場合と比較 |
| Android | 画面をまたぐ画像保持に、戦闘や演奏の一時的な描画負荷が重なる可能性を最初に調べたい | 同じ絵の周回と、違う絵を次々に見る周回を比べる。保持の全面廃止は避ける |

## 1　起動から TAP TO START まで

### ① 本体以外にも15.51 MBのスクリプトが先に走る

**事実**　[index.html L3075–3104](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L3075-L3104) の外部スクリプト24本には、実行を後に回す指定がない。配信一覧のサイズを合計すると15,508,184バイト。取得は並行し得るが、この順で実行した後に本体の起動へ進む。主な内訳は [asset-manifest.json L3652–3662](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/asset-manifest.json#L3652-L3662) 。MBは100万バイト。すべてファイルの大きさで、実際の通信量やメモリ量とは違う。

| ファイル | MB | 見直す範囲 |
|---|---:|---|
| rhythm-mode.js | 8.46 | 起動で参照する曲ID・設定・記録照合用の情報を残し、重い譜面本文を分ける |
| assistants.js | 2.38 | 起動で使う助手の定義と、後から使える会話を分ける |
| changelog.js | 2.29 | 未読判定と最初のお知らせに必要な部分を残す |
| help.js | 1.13 | 見出しや検索用データと本文を分ける |

**見立て・案**　譜面を使う時だけ組み立てても、ファイル自体は先に読む。2.4 MBという値は現行のファイルサイズと一致せず、圧縮後か旧版かは不明。まず更新履歴の過去分やヘルプ本文を、参照元を確認して必要時に読み込む。単純に読み込み順だけ変えると初期化で未定義になり得る。

### ② 69個を毎回まとめる見立ては正しい。毎回の全再コンパイルは未証明

**事実**　[index.html L120–148](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L120-L148) で最大6個ずつ受け取り、合計16,640,051バイトの全件がそろってから [index.html L3135–3165](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L3135-L3165) でBlob（ブラウザ内でまとめたデータ）にし、一時URLから1本として実行する。成功後にURLを取り消す。切れ端には事件簿の台本だけで約1.99 MBも入る（[asset-manifest.json L3704–3708](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/asset-manifest.json#L3704-L3708)）。入口と末尾は [10-core.jsx L2–12](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/10-core.jsx#L2-L12) と [70-bootstrap.jsx L5690–5700](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/70-bootstrap.jsx#L5690-L5700) 。配信用の [10-core.js L1–6](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/game/10-core.js#L1-L6) と [70-bootstrap.js L5691–5698](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/game/70-bootstrap.js#L5691-L5698) も確認した。

保存分を返す仕組み（サービスワーカー）は版が一致して手元にあれば即返す。HTMLは対象外で、一覧との不一致・再試行などは通常取得（[sw.js L146–164](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/sw.js#L146-L164)、[sw.js L195–210](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/sw.js#L195-L210)）。事前ダウンロードの自動処理は有効時に8秒後の予約（[25-asset-cache.jsx L328–333](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/25-asset-cache.jsx#L328-L333)）。これらはJS実行の省略を保証しない。

**見立て・案**　一時URLが毎回変わるため、以前の解析結果の再利用には不利な可能性がある。[WebKitの説明](https://webkit.org/blog/9329/a-new-bytecode-format-for-javascriptcore/)には実行用の中間形式を保存する仕組みがあるが、対象iOSでの再利用条件や全関数の再解析は確認できない。結合時に16.6 MB全部が物理コピーされるとも言えない。さらに一時URLを消しても、window.__mhGameParts が解決済みの配列を参照し続ける。起動一回分の保持で、周回ごとに増える仕組みではない。

- 検証版だけ切れ端の先読みも止め、既存の `runGame('game-system.compiled.js?v=' + GAME_BUILD, false)` を直接使う。版が同じ間は同じURLにする。再試行用の日時は付けない。両方を同時に読ませない。
- 差が大きければ、差分取得を残し、版が変わった時だけ全件検証後に結合して版別URLで保存・配信する案を比較。保存不足・旧版混在・初回の回復経路も試す。現行方式でも実行成功後に `window.__mhGameParts = null` とし、参照を外せる。

### ③ 最初の暗い時間には、絵とスタイルの待ちがある

**事実**　[index.html L200](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L200) の tailwind.css は通常の表示を止める指定。[index.html L3170–3177](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L3170-L3177) のコメントには印刷用として先に読むとあるが、実際のタグに media="print" はなく、10秒待ちの分岐にも通常入らない。静止画面のHTMLは [index.html L3075–3077](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L3075-L3077) 。また歩行画像と背景の完了通知を待って本体の取得を始める。2.5秒の救済と末尾からの開始もある（[index.html L150–153](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L150-L153)、[index.html L175–184](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L175-L184)、[index.html L3135–3138](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/index.html#L3135-L3138)）。版なしの背景は一覧更新を最大1.2秒待つ経路がある（[sw.js L169–181](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/sw.js#L169-L181)）。

**見立て・案**　最初の絵も出ない区間ではここを最優先。起動画面に必要なスタイルだけHTML内に残し、残りを非同期で読み、適用後に本体へ渡す。画像の優先度を高くしたまま切れ端取得を少数から並行開始する。各待ちは重なり得る。秒数は足し算しない。

### ④ セーブを読んだ後にも画像・音・固定の待ちがある

**事実**　[70-bootstrap.jsx L1–6](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/70-bootstrap.jsx#L1-L6)、[70-bootstrap.jsx L5690–5720](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/70-bootstrap.jsx#L5690-L5720) では大量の演出用スタイルを追加してからReactに描画を依頼する。1.2秒は仮画面を外す予備処理。[60-app.jsx L7486–7498](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/60-app.jsx#L7486-L7498) から [60-app.jsx L8270–8281](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/60-app.jsx#L8270-L8281) までに `await storeGet(` がソース上141か所ある（条件分岐を含み、141回の通信という意味ではない）。その後 [60-app.jsx L7145–7187](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/60-app.jsx#L7145-L7187) で背景の表示準備→曲の準備（最大5秒）→効果音の準備（最大5秒）→260ミリ秒→ [60-app.jsx L20557–20562](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/60-app.jsx#L20557-L20562) の開始ボタン。画像待ち自体に制限はなく、画像の失敗や曲の準備失敗では1.5秒後に最初から再試行。効果音の失敗は進める。

曲は保存した選択を使い、既定は「Monster Hero -Another-」1,970,778バイト（[13-bgm-and-rhythm-settings.jsx L11](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx#L11)、[13-bgm-and-rhythm-settings.jsx L1445](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx#L1445)、[60-app.jsx L7553–7558](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/60-app.jsx#L7553-L7558)、[asset-manifest.json L89](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/asset-manifest.json#L89)）。進捗表示で使う旧曲名は270,378バイト（[asset-manifest.json L145](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/asset-manifest.json#L145)）。毎回準備を求めるが、毎回ネットから約2 MBを取り直すとは限らない。長い曲は圧縮状態で準備完了にできる（[14-audio.jsx L587–596](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L587-L596)、[14-audio.jsx L1242–1252](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L1242-L1252)）。

**案**　保存設定が確定した時点で独立した画像と音の準備を並行し、失敗時は代替画像や無音で進めるようにする。タップ時の音声有効化は維持。セーブの移行・読込完了前にゲームへ入れない。保存値の初期化や一括書き戻しはしない。

### iPhoneで判断する方法

ホーム画面から新しく開く場合と、裏から戻るだけの場合を分ける。同じ端末・同じ版・同じ選曲で保存済みの現行版と固定URL版を交互に各10回。画面録画でアイコン→最初の絵→ボタンを測る。検証版では performance.mark（時刻の目印）をHTML先頭、絵表示、本体取得開始、69個完了、外部24本完了、script追加、本体先頭、React描画、セーブ完了、画像・曲・効果音完了、ボタン表示に打つ。中央値と遅い回を比較する。

MacのSafariのWebインスペクタで通信とJSの実行時間を併記。固定URLで短くなっても、取得回数と結合も同時に変わる。追加で同じ1本を取得してBlobにする版と比べる。script追加から本体先頭までには読み込みも含む。HTML先頭より前が長ければホーム画面からの立ち上げやHTML応答を先に調べる。

## 2　Android Chromeでタブが落ちる

### 記録から言えること

提供11件のうち、レイド3件は起動後195〜256秒、ほか8件は420〜1,440秒。12月11日だけでも58〜65 MBで3件。短時間の戦闘負荷と、長時間の画面移動の両方を試す。各画面の滞在時間や正常終了数がないため、発生率は計算できない。

[24-crash-watch.jsx L50–83](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/24-crash-watch.jsx#L50-L83)、[24-crash-watch.jsx L88–101](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/24-crash-watch.jsx#L88-L101)、[24-crash-watch.jsx L110–111](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/24-crash-watch.jsx#L110-L111)、[24-crash-watch.jsx L147](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/24-crash-watch.jsx#L147) では、前面のまま記録が途切れた場合に次回起動で判定する。時刻は最後の保存、秒数は監視開始からの経過。メモリは通常15秒ごとと画面変更時のJS使用量。曲名は最後に通知された曲で、曲名変更時はメモリを測り直さない。**atsu_cup_theme が終了時に鳴っていた証明にも、マーケットが発生源という証明にもならない。**

[JSのメモリ値](https://developer.mozilla.org/en-US/docs/Web/API/Performance/memory)はタブ全体の使用量を示さない。8 GBは端末全体、2〜3 GBはJS用の上限。画像や音、GPU（描画を担当する部分）の使用量や計測間の急増は別途確認が必要。Chromeのエラー画面だけでは、メモリ不足、描画処理の異常、Chrome自体の不具合を区別できない。各記録の build を照合し、対策前の事故を現行版の失敗として数えない。

### ① 画面をまたいで保持する画像と、戦闘用の画像が重なる

**事実**　[20-market-notices-help.jsx L720–776](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/20-market-notices-help.jsx#L720-L776) は画面全体の画像と追加された部品の背景を監視し、URLごとに Image を最大300件保持。画面を離れても残る。data: と blob: は対象外。[70-bootstrap.jsx L5710–5719](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/70-bootstrap.jsx#L5710-L5719) に起動画像を手放す処理がある。[24-battle-fx-renew.jsx L196–207](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/24-battle-fx-renew.jsx#L196-L207) は初回だけ、[71-screen-battle.jsx L805–813](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/71-screen-battle.jsx#L805-L813) は演出の種類ごとに画像と音を先読み。毎フレーム同じ Image を増やす作りではない。

**推測・案**　同じ絵を繰り返し展開するのを抑える対策だが、異なる大きな絵を巡る時は枚数だけでは負担を抑えにくい。例として1024×1024の画像は1画素4バイトなら展開後約4 MiB。300枚が全部展開されたままとは限らない。まず保持数と元の縦×横×4の推定合計を記録。頻繁に使う絵は残し、再利用の少ない大判だけ先に外す。**同じ戦闘の周回で再展開が増えないか**も比較する。

### ② 演奏の描画用の板とジャック演出の一時的な負荷

**事実**　[30-rhythm-play.jsx L2115–2157](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L2115-L2157) はGPUを直接使う背景（WebGL）が無効で光か火花のどちらかが有効だと、両方の画像を作る。火花用は高さが画面の2倍で2組（[30-rhythm-play.jsx L165–169](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L165-L169)）。サイズ変更で再作成し、古いURLは1秒後に破棄。[77-screen-rhythm-multi.jsx L3389–3398](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/77-screen-rhythm-multi.jsx#L3389-L3398)、[77-screen-rhythm-multi.jsx L3539–3552](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/77-screen-rhythm-multi.jsx#L3539-L3552) のマルチ観戦は背景・ノーツ・効果の描画面を使う。待機中に常に動く証拠はない。ジャックは [71-screen-battle.jsx L3177](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/71-screen-battle.jsx#L3177)、[79-screen-raid-jack.jsx L556–561](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/79-screen-raid-jack.jsx#L556-L561)、[37-raid-jack-aura.jsx L37–51](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/37-raid-jack-aura.jsx#L37-L51) で光の帯、輪、影などを重ねる。

**反証と案**　[30-rhythm-play.jsx L402](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L402)、[30-rhythm-play.jsx L1775–1784](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L1775-L1784)、[30-rhythm-play.jsx L2207](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L2207)、[30-rhythm-stage-canvas.jsx L137](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-stage-canvas.jsx#L137)、[30-rhythm-stage-canvas.jsx L411–418](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-stage-canvas.jsx#L411-L418)、[30-rhythm-stage-canvas.jsx L479](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-stage-canvas.jsx#L479)、[77-screen-rhythm-multi.jsx L3522–3528](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/77-screen-rhythm-multi.jsx#L3522-L3528) には停止・破棄処理がある。指定の演奏・ステージ・観戦ファイルに毎フレームの getImageData（画素の読み戻し）は見当たらない。増え続ける漏れより、背景再作成や演出の重なりを優先して測る。光だけなら火花を作らず、火花だけなら光を作らない。再作成中に次の要求が来たら最後の寸法だけ再実行。WebGL使用時は別に背景のみ簡素化、レイドはオーラのみ停止して比較する。判定・敵の強さは変えない。

### ③ 音の同時展開と効果音の持ち越し

**事実**　[14-audio.jsx L434–441](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L434-L441) で音の再生環境を共有。[14-audio.jsx L571–598](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L571-L598) の同じキーと [14-audio.jsx L970–978](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L970-L978) の同じ再生内の同一区間は処理を共有する。[14-audio.jsx L504–508](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L504-L508) も展開呼び出しは1回。通常の曲に4曲・120 MiBの整理目安があり、使用中や最新は例外（[14-audio.jsx L28–35](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L28-L35)、[14-audio.jsx L511–565](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L511-L565)）。現行ではAndroidなら8 GBでも、長さを判別できた50秒超の曲は原則20秒単位（[14-audio.jsx L845](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L845)、[14-audio.jsx L901–927](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L901-L927)、[14-audio.jsx L1110–1134](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L1110-L1134)）。停止時には使用中の印を外し、分割曲も解放する（[14-audio.jsx L1072–1090](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L1072-L1090)、[14-audio.jsx L1238](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L1238)）。

**推測・案**　別曲・別の再生処理では展開が重なり得る。[14-audio.jsx L1257–1284](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L1257-L1284) のジングルや効果音も再生用の音データ（AudioBuffer）を保持し、曲の整理枠だけでは管理できない。例として48 kHz・ステレオ・20秒は約7.3 MiB。[14-audio.jsx L977–987](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L977-L987) で停止後に展開が完了する場合も計測し、古い要求なら登録前に破棄。再生中の次区間を優先して不要な先読みを絞り、効果音には別枠を設ける。マルチ待機と観戦、試聴を連続で切り替えて比較する。音量ゼロでも先読みする経路がある（[60-app.jsx L7033–7035](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/60-app.jsx#L7033-L7035)）ので、消音だけでは切り分けられない。

### ④ 動画を閉じた後の資源

**事実**　[30-rhythm-play.jsx L1266–1283](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L1266-L1283) のMVは定期処理を止め、要素が残っていれば一時停止する。[29-rhythm-screens.jsx L2171–2192](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/29-rhythm-screens.jsx#L2171-L2192)、[29-rhythm-screens.jsx L2224](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/29-rhythm-screens.jsx#L2224) はガイドの動画と次の動画を先読みし得る。[71-screen-battle.jsx L576–591](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/71-screen-battle.jsx#L576-L591) のボス動画も共有の置き場に1本を残す。ジャック戦や報告の11件で動画が使われたかは不明。

**推測・案**　動画ありの経路だけ悪化するなら、終了前に要素を控え、再利用しない動画に限り `v.pause(); v.removeAttribute('src'); v.load();` を実行。次の動画の先読みも比較対象。動画を開かずに再現すれば順位を下げる。

### ⑤ 画面を離れた後のタイマーやイベント

**事実**　[30-rhythm-play.jsx L3266](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L3266)、[30-rhythm-play.jsx L3421–3440](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L3421-L3440)、[30-rhythm-play.jsx L3490](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L3490) は描画予約・演奏・開始待ちを終了する。クエストで音を引き継ぐ例外は [30-rhythm-play.jsx L2786](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/30-rhythm-play.jsx#L2786) 。マルチも [77-screen-rhythm-multi.jsx L719–721](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/77-screen-rhythm-multi.jsx#L719-L721)、[77-screen-rhythm-multi.jsx L3337–3365](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/77-screen-rhythm-multi.jsx#L3337-L3365)、[77-screen-rhythm-multi.jsx L3522–3528](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/77-screen-rhythm-multi.jsx#L3522-L3528)、[77-screen-rhythm-multi.jsx L3783](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/77-screen-rhythm-multi.jsx#L3783) で定期処理、音、次の描画予約、観戦を停止する。明白な無制限の積み上がりは確認できなかった。

**推測・案**　通常終了よりも曲の準備中に戻る、観戦中に退出する、向きを変えてすぐ戻る場面を測る。退出後も旧画面の処理が呼ばれる場合だけ、終了時に予約を取り消し、遅れて戻った処理が次を予約する直前にも画面が有効か確認する。

## 3　Android実機で改善を判定する手順

1. **同じ条件を作る。** Android 10・Chrome 158の当該機で、ゲームの版・設定・画面の向き・他のタブを記録。セーブを消さずテスト用データで行い、ランキング送信や本番の報酬確定は避ける。PCとUSB接続し、[公式の接続手順](https://developer.chrome.com/docs/devtools/remote-debugging)に沿って端末のUSBデバッグを許可。PCのChromeで `chrome://inspect/#devices` → Discover USB devices → 対象タブの inspect。画面転送は止める。
2. **現行と一つだけ変えた版を比較。** AはHOME→同じジャック戦→HOMEを10周。Bは遊び方選択→試聴→マルチ待機→観戦または演奏→退出→マーケット→プロフィール→HOMEを10周。指定曲固定と毎回別曲を分ける。Cは演奏も戦闘もせず画面だけ巡る。各経路を別起動で、過去最長24分を超える30分以上、各版で3回を目安にする。途中終了も回数・秒数を残す。
3. **Performance（動きの記録）。** Memoryを有効にし、開始前と後半に各30〜60秒だけ記録。初回・5周・10周の同じHOMEに戻り30秒待った時の値と、演出中の山を比べる。JS Heap、Nodes、Listeners、表示される場合はGPU Memory、長い処理、描画の遅れ、退出後の Animation Frame・Timer Fired の呼出元を見る。接続を外した長時間試験も行う。
4. **[Memory（残った物の調査）](https://developer.chrome.com/docs/devtools/memory)。** 別の診断回で同じHOMEに戻って不要物を回収後、開始・5周・10周の Heap snapshot を比較。Detached（画面から外れた要素）、Image、Canvas、Video、AudioBuffer、ArrayBuffer の件数と Retainers（誰が保持しているか）を見る。コンソールで要素自体を保持しない。単に残っているだけで漏れとは判定しない。
5. **数字を突き合わせる。** コンソールで参照できれば `imageKeepAlive.size()` と `Audio_.diagnose()` の数値を控える（[20-market-notices-help.jsx L775–776](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/20-market-notices-help.jsx#L775-L776)、[14-audio.jsx L1356–1373](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L1356-L1373)、[14-audio.jsx L1819](https://github.com/aknkakykhk-maker/monhero/blob/e97236c4de15bb2f4c816631e5c86e5ad5b22522/monster-hero/src/parts/14-audio.jsx#L1819)）。keptAudioMB は通常の保存音、decodedMB は累計。後者の増加だけでは漏れを示さず、前者にも分割再生中の全区間は含まれない。検証版では区間数・同時展開数・描画面の総画素数も併記。
6. **タブの外を確認。** JSの記録だけでは画像やGPUの実量は測れない。可能ならAndroidの診断用PCコマンド `adb shell ps -A` でChrome関連の処理を調べ、`adb shell dumpsys meminfo <PID>` で各処理の実使用量の目安（TOTAL PSS）を同時刻に記録。描画担当とタブの処理を区別できない場合は端末全体の傾向と明記する。終了前後の `adb logcat -v time` でメモリ不足による終了、GPUの異常、クラッシュの記録と対象番号を照合。記録がなければ原因不明のままとする。

**合格の目安**　現行で再現した条件で修正版は全試行ともタブ終了ゼロ。後半のHOMEで残量や旧画面の処理数が周回に合わせて増え続けず、演出中の最大値も改善。音切れ・判定ずれ・再入場不良がなく、iPhoneの最初の音と見た目も維持。現行でも再現しなければ「試験中は再発なし」と報告し、解決済みとはしない。
