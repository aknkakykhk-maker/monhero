# 起動の重さと Android で落ちる件 チャッピーに調べさせる頼み文(2026-12-12 窓口)

社長「この重い原因とバトルやモンビーでアンドロイドが落ちるのとあわせてチャッピーに確認させるプロンプトつくって」。
開発部(起動の担当)も並行して直している(台帳 r1211-052・Android は r1210-002〜038)。チャッピーの答えは、開発部の調べと突き合わせる材料にする。
下の枠の中をそのままコピーしてチャッピーへ貼る。

答えの置き場所: `docs/progress/chappy-review-2026-12-12/received/`。

```
ブラウザで動くスマホ向けゲーム「モンスターヒーロー」(静的サイト・GitHub Pages・React を素の JS で動かす・ビルドツールなし)で、2つの困りごとの原因を、コードを読んで調べてください。コードは書き換えなくてよいです。調べた結果と、直し方の案を出してください。

■リポジトリ(公開): https://github.com/aknkakykhk-maker/monhero (main)
本番: https://aknkakykhk-maker.github.io/monhero/monster-hero/
開けなかったら、調べ始めずにそう言ってください。推測だけで答えないでください。

■困りごと1: 起動が重い(iPhone のホーム画面のアプリ)
- 開いてから、タイトル(TAP TO START)が出るまで、暗い画面のままが長い
- 前に一度直した(本体を69個の切れ端に分けて、変わった切れ端だけ取り直す。サービスワーカーは保存した物からすぐ返す)。通信はほぼ保存した物から読めているのに、まだ重い
- こちらの見立て(確かめてほしい): 毎回、69個の切れ端を1つの blob(約16.6MB)にまとめ直して読み込んでいる。blob の URL は毎回変わるので、iPhone の Safari(WebKit)が前回コンパイルした結果を使い回せず、16.6MB の JS の解析を毎回やり直しているのではないか
- 起動時に、モンヒロビートの曲データ data/rhythm-mode.js(2.4MB)とタイトル曲の mp3(約2MB)も毎回読んでいる
- 見てほしいファイル:
  - 読み込みの入口(切れ端の一覧 GAME_CHUNKS・blob でまとめる所): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/index.html (100〜160行目あたりと、3100〜3160行目あたり)
  - サービスワーカー: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/sw.js
  - 切れ端: https://github.com/aknkakykhk-maker/monhero/tree/main/monster-hero/game
  - 起動の流れ(本体の最初と最後): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/10-core.jsx 、 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/70-bootstrap.jsx

■困りごと2: Android の Chrome だけ、モンヒロビートとバトルで落ちる
- 端末: Android 10・Chrome 158(テスターの端末・メモリ8GB)。iPhone では落ちない
- 落ち方: タブが落ちる(Chrome の「このウェブページの表示中に問題が発生しました」)。次に開くと、ゲームが「前回、〜の途中でゲームが終わってしまったようです」と出す
- これまでにやった直し: 全曲の譜面(約900本)を起動で全部組み立てていたのを、使う曲だけ組み立てる形にした(起動直後の JS 53→33MB)。それでも落ちる
- 落ちた記録(ゲームが自分で送っている記録・日本時間・新しい順。mem_mb は JS が使っていたメモリ):
  - 12/11 16:12 モンヒロビートのマルチの画面・遊んで603秒・65MB・曲 atsu_cup_theme
  - 12/11 11:14 マーケットの画面・675秒・58MB
  - 12/11 06:57 モンヒロビートの遊び方を選ぶ画面・1005秒・58MB
  - 12/10 11:53 モンヒロビートのマルチ・1440秒・179MB
  - 12/10 06:21 プロフィールの画面・859秒・93MB
  - 12/10 00:35 レイドバトル(ジャックB)の戦い・256秒・111MB
  - 12/10 00:30 モンヒロビートの遊び方を選ぶ画面・1112秒・98MB
  - 12/09 12:32 レイドバトル(ジャックA)の戦い・227秒・111MB
  - 12/09 05:31 HOME・420秒・125MB
  - 12/09 00:57 モンヒロビートの遊び方を選ぶ画面・1266秒・159MB
  - 12/08 21:59 レイドバトル(ジャックA)・195秒・98MB
  - JS のメモリ上限は約2〜3GB と出ていて、JS のメモリ(58〜179MB)は上限よりずっと小さい。なので「JS の外」(音のデコードした中身・画像のデコード・canvas や GPU の描画の板・動画)が原因ではないか、と疑っている
- 見てほしいファイル:
  - モンヒロビートの遊ぶ所: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/30-rhythm-play.jsx 、 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/30-rhythm-stage-canvas.jsx 、 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/29-rhythm-screens.jsx 、 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/77-screen-rhythm-multi.jsx
  - 音: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/14-audio.jsx
  - バトルとレイドの演出: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/71-screen-battle.jsx 、 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/24-battle-fx-renew.jsx 、 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/79-screen-raid-jack.jsx 、 https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/37-raid-jack-aura.jsx
  - 落ちた記録を取る所: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/24-crash-watch.jsx
  - 絵や音の保存: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/25-asset-cache.jsx

■調べてほしいこと
1. 困りごと1の本当の原因。こちらの見立て(blob のせいでコンパイル結果が使い回せない)が正しいか。ほかに起動で重い所(起動時に全部読み込んでいる大きなデータ・最初の描画の前に動く重い処理)はないか
2. 困りごと2の原因の候補を、可能性の高い順に。とくに次の4つ:
   - 音: AudioBuffer を作り続けて捨てていない、decodeAudioData の重ね呼び、曲ごとに AudioContext を作っている
   - 画像: 大きな PNG を何枚もデコードしたまま、毎回新しい Image を作る
   - canvas: 大きな canvas を何枚も作って消していない、毎フレームの getImageData など
   - タイマー・requestAnimationFrame・イベントの外し忘れ
   落ちた画面が「遊び方を選ぶ画面」「マーケット」「プロフィール」など遊んでいない画面のこともある。前の画面の後片づけ漏れ(画面を離れても残る物)も疑ってほしい
3. それぞれ、どのファイルの何行目あたりか、なぜそれが原因になるか、どう直すか(短いコードの形でよい)
4. 直したあと、Android で落ちなくなったことを確かめる方法(Chrome の chrome://inspect で見る所、Performance・Memory で何を見るか)

■書き方
- 日本語で、ふつうの言葉で(社長が読む)。専門の言葉は一度だけ説明をつける
- 「確かめた事実」と「推測」を分けて書く。コードを開いて確かめた所には、ファイルのリンクと行番号を書く
- 原因の候補は多くても各5つまで。大事な順に

■GitHubへ置く
調べた結果を1つのファイル(Markdown)にまとめて、リポジトリ aknkakykhk-maker/monhero の main ブランチへ追加してコミットしてください。
置き場所: docs/progress/chappy-review-2026-12-12/received/
ファイル名: boot-and-android-crash-report.md(同じ名前があれば上書きせず _v2 を付ける。この場所以外のファイルは、追加・変更・削除しない。ゲームのコードは書き換えない)
コミットメッセージ: 調べ: 起動の重さと Android で落ちる件(チャッピーの調べ・コードは変えていない)
終わったら、コミットのリンクを見せる。GitHub に置けなかったときだけ、ファイルを渡す

■クロードへの引き継ぎ
最後に、次の形の文を、--- で囲んでそのまま貼れるように書いてください。
---
起動の重さと Android で落ちる件を、チャッピーがコードを読んで調べました。
置き場所: docs/progress/chappy-review-2026-12-12/received/boot-and-android-crash-report.md
コミット: (コミットのリンク)
いちばん怪しい原因: 起動=(一言) / Android=(一言)
お願い: 開発部の調べ(台帳 r1211-052・r1210-002〜038)と突き合わせて、正しい所から直してください。セーブデータとランキングは壊さない。
---
```
