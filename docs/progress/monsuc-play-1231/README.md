# モンサク β4　育成から次の編成まで

[育成を通した動画を見る（1分57秒、音声なし）](play.mp4) ・ [開始時の確認](play/start.png) ・ [編成の7体](play/party.png)

## 直したもの

写真の「前」「後」は390×844。下の比較表で320×568と844×390も見られます。原因のファイルは [monster-hero/src/parts](../../../monster-hero/src/parts)、検査は [tools/success](../../../tools/success) にあります。

|起こし方|起きたことと修正結果|原因の場所|写真|対応|
|---|---|---|---|---|
|1. ちから964でみゅあのキラキラ声援を使い、丸太割りの持ち物からセメールの果実を使う|予告が+44でも実際は+35。上限999までの+35に修正。ききの一撃入魂でも、950から+61の予告を実際の+49に合わせた|56-monhero-success-main.jsx の `MsxStRow` が予告に上限を反映していなかった|[前](before/train-mua-390x844.png)・[後](after/train-mua-390x844.png)|修正済み|
|2. 氷の峰でガッチョを選び、見込みを開いて赤汁を使い修行する|技の確率は83%から99%に更新。6能力の予告は順に 10・17・13・4・4・10 だった。実際と同じ 3・18・2・4・4・0 に修正|56-monhero-success-r3-quest.jsx の `previewRows` で、基礎値の端数処理と上限が実行時と異なった|[前](before/quest-390x844.png)・[後](after/quest-390x844.png)|修正済み|
|3. チケット運が働くアタッカー杯で「初めの一勝」から「一人前」に昇格する|所持数は1枚から3枚、賞品も+2枚なのに昇格画面は+1枚。昇格画面も+2枚に修正|56-monhero-success-r3-cup.jsx の `data-msx-r3-upticket` がランク差だけを表示していた|[前](before/rank-up-390x844.png)・[後](after/rank-up-390x844.png)|修正済み|
|4. 優勝済みのアタッカー杯で受付のスキップを選び、負けて時渡りの砂時計を使う|再戦も勝手にスキップされた。通常・虹の両方で「試合へ」「結果だけ見る」を選び直せるようにした|同じファイルの `rematchWith` で受付のスキップ指定が次の試合にも残った|[前](before/lose-rematch-390x844.png)・[後](after/lose-rematch-390x844.png)|修正済み|
|5. 100体入ったボックスで引退の振り返りを開く。未育成の合体モンスターから育てた場合も試す|どちらも101/100体と出た。新規なら空き1体分が必要、元の枠を使うなら100/100体と案内する|56-monhero-success-r3-retire.jsx が一律に1体を加算。56-monhero-success-r3-store.jsx の確定時と同じ `msxR3RetireRoom` で判定するようにした|[前](before/preview-full-390x844.png)・[後](after/preview-full-390x844.png)|修正済み|
|6. 育成完了からマスモンボックスを開き、1体とお別れして戻る|ランキングの欄が消え、古い体数が残った。登録待ちを含む結果を保ち、戻ると体数を読み直す|56-monhero-success-r3-retire.jsx の `MsxR3Retire` が完了後も戻るたびに結果を消していた|[前](before/retire-back-full-390x844.png)・[後](after/retire-back-full-390x844.png)|修正済み|
|7. 縦画面でみゅあ、ききのトレーニングを開く|助手の名札が持ち物ボタンに隠れた。見出しの下に置いて両端のボタンと分離した|56-monsuc-kit.jsx の `.lk-name` が持ち物と同じ右上に配置されていた|[前](before/train-kiki-390x844.png)・[後](after/train-kiki-390x844.png)|修正済み|

1・2・7 は `monsuc-item-preview-browser-check.js`、3 は `monsuc-rank-ticket-check.js`、4 は `monsuc-skip-rematch-check.js`、5 は `monsuc-save-safety-check.js`、6 は `monsuc-retire-box-browser-check.js` が再発を検出します。

画面の漢字表記の検査でも、元の枝からある3か所の指摘に対応しました。アシスト選択の「のこりポイント」を「残りポイント」に、ヘルプの「くわしい説明」を「詳しい説明」に直し、画面設定内のコメントも直しました。アシスト選択で「残りポイント」と読めるかも引退画面の検査に加えています。下の表記2組は該当部分の文だけを切り替えて撮影しました。

## 遊んだ記録

依頼の3回は、手元の Chromium で1回ごとに新しい検査用データを用意し、Playwright で画面のボタンを押しました。モッチーを選び、フレンドのメロちゃんを含む6体と助手みゅあを編成。モモのキビダンゴとガロエ印の野菜ジュースを持ち込みました。3回とも46ターンを終え、エンディング、引退、アシスト取得まで進めました。次の育成では、引退した個体を3枠目に選び、編成の効果を開きました。

|遊び方|大会とごはん|評価・総合力|次の育成|
|---|---|---|---|
|勝ち続ける（動画）|7勝、食事7回|[SS1・16,165](play/win-done.png)|[編成](play/win-next.png)・[効果](play/win-effects.png)|
|時々負ける|9勝3敗、食事9回。8・16・32ターンの任意大会で敗北|[S4・15,946](play/mix-done.png)|[編成](play/mix-next.png)・[効果](play/mix-effects.png)|
|おまかせ「攻め」|通常の入口から[名場面](play/digest.png)を進めた。食事を個別に選ぶ場面はなかった|[B5・10,345](play/oma-done.png)|[編成](play/oma-next.png)・[効果](play/oma-effects.png)|

最初の2回は検査用の勝敗ボタンで結果を指定し、デビュー戦、各期のヒーローズリーグ、期末、ヒーローズファイナルの1回戦・準決勝・決勝を通りました。動画は1回目のブラウザ録画を早送りし、待ち時間を短くしたものです。通しの記録は #11326 の調査開始時点 `4263396`、修正の基点は作業枝を作ったときの先端 `53a1b6c` です。

さらに通常の入口から、勝敗を指定せず、試合のオートを使ってもう1回育てました。デビュー戦とジュニア・ミドル期は優勝し、プロ期は[敗北](play/normal-lost.png)後に砂時計で[再戦](play/normal-rematch.png)。再び負けて準優勝を受け入れ、ファイナル1回戦に勝利しました。準決勝で負けて「使わない」を押すと45ターン目で終了。4勝で食事は4回、[A6・13,883](play/normal-done.png)で引退し、[次の育成](play/normal-next.png)の[編成効果](play/normal-effects.png)まで進めました。

- [手動戦](play/manual.png)ではオートを切って技を選び、アタッカー杯で九尾丸に8ラウンドで勝利。賞金は3,000G、ランクは維持、能力ポイントは60。[ライバル戦](play/rival.png)ではトラオに勝ち、能力ポイントは90。敗北後の再戦と「あきらめる」も操作しました。
- [ごはんを選ぶ前](play/meal.png)と[確定直後](play/meal-result.png)に中断、続きから再開、再読み込み。候補3つが変わらず、マインドジャムでライフが700から715になった後は再表示されませんでした。ライバル戦の食事を続けて2回押したときも効果は1回でした。
- イベントで選択肢を押し、博士の提案を断りました。[図鑑](play/dex.png)は8タブとイッサ博士の本文、[ランキング](play/rank.png)は検査用3件の一覧、詳細、血統の絞り込みを操作しました。
- [染色](play/dye.png)でモッチーの頭を黄にし、次の変更を取り消して黄が残ることを確認。[合体](play/fusion.png)ではすぐに2回押しても7体のまま。確認後にウンディーネとモッチーからヤオビクニが生まれ、6体になりました。満杯時の引退は1体とお別れし、選んでいたアシストを維持して100体で完了しました。
- 編成の効果で[ブラウザの戻る](play/back.png)を押すと編成に戻り、[横向き](play/rotate.png)の案内から[縦向き](play/portrait.png)に戻しても編成を維持。[フレンド利用時の通信断](play/offline.png)では開始を連打しても育成が始まらず、ベースモンで始める選択肢が出ました。

## 残ったもの・確かめられなかったこと

実機の回転やタッチ操作、実際のフレンドやランキングのサーバーとの送受信、復旧後のサーバーへの反映は未確認です。外部通信を止め、フレンドとランキングは手元で応答を用意しました。3寸法の比較では大会直前や引退直前などの状態を用意して該当画面を表示しています。通常の入口からの横向きでは縦向きへの案内が出ます。

## 修正前後の写真

|場面|390×844|320×568|844×390|
|---|---|---|---|
|1・7　キラキラ声援と果実|[前](before/train-mua-390x844.png)・[後](after/train-mua-390x844.png)|[前](before/train-mua-320x568.png)・[後](after/train-mua-320x568.png)|[前](before/train-mua-844x390.png)・[後](after/train-mua-844x390.png)|
|1・7　一撃入魂と果実|[前](before/train-kiki-390x844.png)・[後](after/train-kiki-390x844.png)|[前](before/train-kiki-320x568.png)・[後](after/train-kiki-320x568.png)|[前](before/train-kiki-844x390.png)・[後](after/train-kiki-844x390.png)|
|2　氷の峰と赤汁|[前](before/quest-390x844.png)・[後](after/quest-390x844.png)|[前](before/quest-320x568.png)・[後](after/quest-320x568.png)|[前](before/quest-844x390.png)・[後](after/quest-844x390.png)|
|3　チケット運と昇格|[前](before/rank-up-390x844.png)・[後](after/rank-up-390x844.png)|[前](before/rank-up-320x568.png)・[後](after/rank-up-320x568.png)|[前](before/rank-up-844x390.png)・[後](after/rank-up-844x390.png)|
|4　スキップ後の再戦|[前](before/lose-rematch-390x844.png)・[後](after/lose-rematch-390x844.png)|[前](before/lose-rematch-320x568.png)・[後](after/lose-rematch-320x568.png)|[前](before/lose-rematch-844x390.png)・[後](after/lose-rematch-844x390.png)|
|5　満杯で新たに引退|[前](before/preview-full-390x844.png)・[後](after/preview-full-390x844.png)|[前](before/preview-full-320x568.png)・[後](after/preview-full-320x568.png)|[前](before/preview-full-844x390.png)・[後](after/preview-full-844x390.png)|
|5　未育成からの引退|[前](before/preview-swap-390x844.png)・[後](after/preview-swap-390x844.png)|[前](before/preview-swap-320x568.png)・[後](after/preview-swap-320x568.png)|[前](before/preview-swap-844x390.png)・[後](after/preview-swap-844x390.png)|
|6　育成完了に戻る|[前](before/retire-back-full-390x844.png)・[後](after/retire-back-full-390x844.png)|[前](before/retire-back-full-320x568.png)・[後](after/retire-back-full-320x568.png)|[前](before/retire-back-full-844x390.png)・[後](after/retire-back-full-844x390.png)|
|表記　アシスト選択|[前](before/points-390x844.png)・[後](after/points-390x844.png)|[前](before/points-320x568.png)・[後](after/points-320x568.png)|[前](before/points-844x390.png)・[後](after/points-844x390.png)|
|表記　ヘルプ|[前](before/help-390x844.png)・[後](after/help-390x844.png)|[前](before/help-320x568.png)・[後](after/help-320x568.png)|[前](before/help-844x390.png)・[後](after/help-844x390.png)|
