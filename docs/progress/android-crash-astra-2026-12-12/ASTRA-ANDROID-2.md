# アストラに Android で落ちる件をもう一度任せる頼み文(2026-12-13 窓口)

社長「この件もっかいアストラに任せてみる」。1回目(ASTRA-ANDROID-1.md・#9774)と、こちらの追加の直し(#9784)のあとも、
事件簿の読む画面で約1分で落ちた(直す前は3〜8分 → 悪化)。今回は「再現できる見立て」と「場面ごとに読む形」を中心に頼む。
アストラは枝 astra/android-crash-2 と PR まで。開発部が再現の環境で前後を測り、社長に見せてからマージ。

```
スマホのカードバトルゲーム「モンスターヒーロー」(ブラウザで動く静的サイト・ビルドツールなし・React)の、「Android の Chrome でだけゲームが落ちる」不具合を、もう一度調べて直すコードを書いてください。前回あなたが直した物(PR #9774)と、こちらが足した直し(#9784)を入れたあとも落ち、しかも早く落ちるようになりました。直したコードは専用の枝に置いて PR を出すところまでです。main には入れない・マージしないでください。

■まず開いて読む(リポジトリ aknkakykhk-maker/monhero の main)
- 開発の決まり: https://github.com/aknkakykhk-maker/monhero/blob/main/CLAUDE.md
- 前回の資料と見立て: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/android-crash-astra-2026-12-12/CRASH-DATA.md
- 前回のあなたの報告: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/android-crash-astra-2026-12-12/REPORT.md
- これまでの調べ: https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/android-crash-2026-12-10/REPORT.md
- 事件簿の画面: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/79-screen-xmas-novel.jsx
- 音: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/14-audio.jsx
- 落ちた記録: https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/24-crash-watch.jsx
- 自動ダウンロード(社長は原因ではないと見ている): https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/25-asset-cache.jsx
- 開けなかったら、作り始めずにそう言う

■新しい記録(2026-12-13 01:08 JST・#9784 の入った版)
端末 Android 10・Chrome 158・画面 707x739・画素の密度 2.63。足あと(起動からの秒 画面 m:JSのMB n:部品の数 i:画面の img の数 c:canvas の画素 最後の語は層):
15 HOME m61 n338 i59 → 21 RAID_JACK m61 n110 i1 event → 30 read m61 n266 i3 → 45 read n276 → 60 read n296 i2 → 75 read n300 i2 → 落ちる
- JS のメモリは 61MB で横ばい・部品も img もほぼ増えない・canvas は 0。それでも事件簿の「読む画面」で約50秒で落ちる
- 直す前(12/12 昼)は同じ画面で 165〜465秒で落ちていた。今夜の直し(雪を transform で動かす層・:has() で背後を隠す・ノイズの層の縮小・Android では常時動く飾りを止める)のあと早くなった
- モンヒロビート(演奏・選曲)でもたまに落ちる。事件簿のほうが落ちやすい。iPhone・iPad では落ちない

■社長と窓口の見立て(確かめてほしい。鵜呑みにしない)
1. 画面に出ていない所で何かが動き続けている・先回りで準備している: 事件簿を開いたとき、先の場面の絵・BGM・環境音・効果音をまとめて読み込み・解いて待たせている(new Image・decode・decodeAudioData・audio の preload)。鳴らしていない音を動かし続けている。使い終えた絵・音を捨てずに抱えている。これらは足あとの m(performance.memory)や i(document.images)に出ない
2. モンヒロビートと事件簿の共通点で、事件簿のほうが多い物(音を重ねる数・切り替えの多さ・全面の大きな背景の絵・画素の密度 2.63 での大きな層)
3. 今夜の直しで合成の層(GPU のメモリ)が増えて悪化した

■作ること
- 上の見立てを、コードを読んで1つずつ確かめ、根拠をファイル名と行で示す。推測は推測と書く
- 社長の案で直す: 事件簿の読む画面は「場面が変わるときだけ短い読み込み中を出し、その場面の絵と音だけを用意する。前の場面の絵と音は捨てる(src を外す・参照を切る・音のノードを止めて切る)。先の場面の先読みはしない。読む画面にいる間、裏で何も読み込まない・動かさない」。モンヒロビートにも同じ考えで当てはまる所があれば直す
- 今夜の直しで層が増えた所が見つかれば、Android では元の形に戻す
- できれば再現の仕組みを作る: Chromium(707x739・倍率 2.63)で GPU のメモリに上限をかける等して、読む画面を2分以上開いたときに「直す前は落ちる/直した後は落ちない」、または解いた絵・音の合計の大きさが「前は増え続ける/後は増えない」を数字で示す。できなければ「再現できていない」と正直に書く
- 見た目(字・絵・押せる物・話の中身)と遊びは変えない。変わる所は PR の説明に書く

■絶対に守ること
- 触ってよいのは monster-hero/src/parts/ の .jsx と、報告 docs/progress/android-crash-astra-2026-12-12/REPORT-2.md(同じ名前があれば _v2)だけ
- monster-hero/src/game-system.jsx と game-system.compiled.js は触らない(こちらで作り直す)
- 保存データ(mh_ で始まるキー)の名前・意味・形を変えない。ランキング・サーバーの送信を変えない
- 検査を消す・ゆるめる・飛ばすことはしない
- 動かせるなら node tools/build.js と node tools/run-checks.js --changed を回して結果を書く。動かせないなら正直に書く

■GitHubへ置く
- 新しい枝を main から作る。枝の名前: astra/android-crash-2
- コミットメッセージと PR の題: Android で落ちる件(事件簿・モンヒロビート)を場面ごとに読む形で直す(アストラで作成)
- PR の説明に「確かめた見立て(根拠の行)・直したこと・変えていない所・再現と前後の数字・確かめた事・確かめていない事」
- マージはしない。PR のリンクを見せる

■クロードへの引き継ぎ(最後に、そのままコピーできる文を1つ書く)
---
クロードへ。Android で落ちる件をもう一度調べて直すコードを専用の枝に置き、PR を出しました(マージはしていません)。
枝: astra/android-crash-2
PR: (PR のリンク)
報告: docs/progress/android-crash-astra-2026-12-12/REPORT-2.md
お願い: 枝を取り、node tools/build.js と node tools/run-checks.js --changed を回し、コードと見立ての根拠を1つずつ点検してください。再現の環境で直す前と後を測り、落ちないことを数字で確かめてから、社長に見せてマージしてください。台帳に1行足してください。
---
```
