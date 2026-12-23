# G組(MFバトルカード)の続きのメモ — タクジョウ

2026-12-22 21時ごろ。枝 `claude/card-refresh-takujo-20261222`(親は `claude/all-screens-refresh-20261222`)。PR は無し・main に入れていない・公開の印は切のまま。

## 決まっていること

- トップ・デッキ編成・デッキを組むは、社長が「この形で進める」(窓口から 12/22)。石の色は、カードの画面は全部藍色
- 週間報酬・デッキ登録・大会・個人杯のごほうびの受け取りの演出はオイワイくんが入れる(`claimWeekly`・`claimDeckRewards` の後ろ、`99-card-tournament`・`99-card-cup-prize`)。売り場と開封はパックくん

## できたもの

| 画面 | 写真 | 社長の返事 |
| --- | --- | --- |
| トップ・デッキ編成・デッキを組む | G1・G2・G3 | OK |
| 窓口の直し3点(横568の顔・「消す」44px・「＋」の見分け) | G6 | 直しの声なし |
| 対戦を選ぶ・相手を選ぶ・デッキを選ぶ・結果・ランクアップ | G4・G5・G8 | そのまま進める(12/22) |
| 対戦中 | G9(本体)・G13(札の重なりの直し) | 「この形で決まり」。G13 も OK |
| 図鑑・ルール・記録・オプション / ランキング・マルチの部屋・デッキ登録・ほかのブリーダー / 個人杯・大会 | G10 / G11 / G12 | OK(12/22「この形で入れる」)。直し3点は G14 |
| 履歴・観戦・レイドの結果・スターター選び・デッキ登録の「戦い方」「登録」 | G15(縦)・G16(横・320) | OK(12/22「この形で入れる」)。仕上げは G19・G20 |

- 対戦中は本体に入れた(`42-refresh-g.jsx` の「対戦中: B案」・`RefreshCardBoardScene`・`refreshGWhy`、84 の印 `data-rg-phase`・`data-rg-on`・`data-card-foe-head`)。見本の CSS(`tools/card/board-samples/`)は選んだ跡として残してある
- 公開前の見た目で検査を回す: `MH_REFRESH=1 node tools/card/<検査>.js`(`tools/boot/quiet-boot-seed.js` を使う検査だけ)。マルチ 66・観戦・ダブルタップは全部 OK
- 藍色の土台(帯・タブ・ボタン・札・窓)は、カードを開いている間だけ付く印 `html[data-mh-card]`(`useRefreshCardTint`)で全カード画面に敷いてある
- 重さ: トップ〜デッキを組む・対戦を選ぶ〜対戦中は本番並みか以下(JS のメモリは +0.1〜0.4MB)。結果・ランクアップは測っていない

## 残り

1. 親の枝を時々取り込む(12/22 17時前に1回済み。`42-refresh-stone.jsx` の最後の行は、各組の `refresh…Css()` を全部残す)
2. 変更に合う検査: `node tools/run-checks.js --changed --base origin/claude/all-screens-refresh-20261222`(12/22: 450本中 OK 448。NG は `monster-ko-check`(親で直し済み)と `assistant-art-scenes-check`(横568で音の時刻が重なるエラー1件。前の回は OK・原因は未確認))
3. 済み: 対戦の音(`se-cb-*` 28本・`se-bt2-*`・`SeKit`)と、当たりの音・数字を絵の当たる瞬間(`.hit`)にそろえる直し(動画 G17・G18)。鳴らし分けは 42-refresh-g.jsx の `refreshCardHitSe`・`refreshCardSe`。時刻は `node tools/card/card-se-record.js <出力.mp4> [--moves]` で測る
   済み: 台詞・記録・「したこと」の札の重なり(G20)。`node tools/card/card-refresh-shoot.js <出力> --only cutline --sizes tate,s320,yoko,s568` で毎回同じ場面を作って測る
   済み: 戦い方のアイコン(G21)・立ち絵を体の真ん中に・ビートPの玉(G22)
   社長 OK(12/23「この形で進める」・窓口が中継): 対戦前の VS の画面(G23。`42-refresh-g.jsx` の `RefreshCardVs`)。#10583 が main に入ったら、最新の main へ入れて PR を出す。いまは枝 `claude/card-vs-takujo-20261223`
   窓口 OK: 相手を選ぶ画面のデッキの選び口を1行44pxに(G24・VS と同じ PR に入れてよい)
   VS の重さ: `node tools/card/card-vs-shoot.js <出力> --weight`。CPU は本番の約1.3倍(縦 181→243ms・横 219→287ms・2.3秒の合計)・コマ落ち0・絵の量 +0.5MB
4. 重さ: 図鑑 +5%・オプション +10% ほど、開いた時の CPU が本番より多い(縦390・3回の中央値。本番側も測るたびに2〜3割揺れる)。JS のメモリは +0.5MB
5. どの検査でも新しい見た目で回せる: `NODE_OPTIONS="--require $PWD/tools/boot/refresh-preload.js" node tools/card/<検査>.js`

## 見つけた、いまの本番の不具合

- 横画面で、カードランクアップの演出が右の列に閉じ込められて切れる(送る箱のぼかしが中の fixed まで切る)。新しい見た目では `refreshGPortal` で直した。本番だけの先の直しは不要(社長「大型アプデで直す」)

## 道具

`tools/card/card-refresh-shoot.js`(使い方は先頭)。写真 = `--only … --sizes …`・押す確認 = `--press`・重さ = `--weight`(対戦の道は `--battle` も)・切のとき画素で比べる = `--off --still`

## いまの所(2026-12-23 11時ごろ・PR を出す前)

- 渡す枝は `claude/card-vs-rankup-20261223`(パックくんの `claude/card-pack-refresh-20261222` 2a608ac3 の上に、**VS・選び口44px・カードランクのお祝い** だけを載せた物)。まとめ役はイッシンくん2(`session_0113GBaEXbe9Gj3RcwKycH7P`)。単独の PR は出さない
- お祝いの部品だけをキョクメンくんの枝 `claude/beat-check-fixes-20261223` から写した。ほかのビートの直しは入れていない。向こうが main を取り込む時、この塊は main の側を採ってもらう(伝え済み)。見本の枝 `claude/card-rankup-takujo-20261223` は向こうの枝を丸ごと含むので使わない
- 社長 OK: VS「この形で進める」・お祝い「この形で進める」(窓口が中継・横画面の2か所の直しも窓口が確かめ済み)。選び口は窓口 OK
- **VS の重さ**(2.3秒の合計・5回の中央値): CPU 縦 60.6→64.5ms / 横 60.4→89.0ms(横は 63〜90 と揺れる)。重ねる枚数 19→17。絵 23.0→24.0MB。遅れたコマ 0。効いたのは、景色を canvas でなく先に切り出した画像(`scenes/card-tate.webp`・`card-yoko.webp`)にした事。残りは毎コマに薄く散っていて、景色と石の絵の分(+1MB)と合わせ、見た目か動きを変えないと下がらない
- 測る時の決まり: 裏のタイトル画面を消し、カードの画面の印を先に付けてから測る(道具に入れた)。ほかの物を同時に動かさない
- `card-battle-browser-check.js` を新しい見た目で回すと2件 NG。①パックを開ける所の時間切れ = 新しい開け方に「open」の段階が無い(専用の `card-pack-stone-browser-check.js` がある) ②⑲「まとめ」= 前から時々落ちる物(HANDOFF.md)。どちらも VS・お祝いの変更とは別
- 残り: 結果・デッキ登録・大会・個人杯・マルチの部屋の重さの測り / iPhone の実機
