# 月例点検 2026-12(検査部・ミハリ)

台帳 r1119-111 と同じ形(社長 12/08 0時ごろ「寝るから月例点検しといて」)。点検は見つけて報告するだけ。**直した物は 0 件・公開した物も 0 件**
(判断が要る物ばかりで、小さく確かな直しは見つからなかった)。点検の日時: 2026-12-07 15:00〜12-08 07:00 ごろ(JST)。main は #9270 の時点。

## 先に読む(結論)

- **全検査 1204 本のうち回した 1184 本: OK 1075 / NG 103 / 時間切れ 6**(`run-checks.log`)。
  NG の 103 本のうち **56 本は「元から落ちている」印つき**(開発部が整理中。`known-ng.txt`)。**今回新しく落ちた(印なし)は 47 本**(`new-ng.txt`・下の表)
- **一番大きい物**: ①切り欠き(横向きで押す物が左右 35〜39px 入る・38 件・前からある) ②ランキングの検査道具 `tools/speed/home-weight-measure.js` が助手の中継(functions/v1)を差し替えておらず、**本物の AI を呼ぶ**(`breeder-level-table-check` が NG) ③助手ライフの検査が 12 本ほど NG(前月 H4 の続き) ④iPhone で結果画面を描けない(`wave-result-layout-check`)
- 保存データの検査(`legacy-save-boot`・`screen-error-boundary`)と必須の検査は **すべて OK**。ランキングは NG が 7 本(`breeder-level-table`・`power-ranking`(新しい)と、元から落ちている 5 本)で、**送信・自己ベストの上書きを見る検査は NG に入っていない**
- 衛生チェック: 異常なし(⚠️ は基準値が古いだけ。下)。API 総点検はしていない・新しい検査は足していない

## やり方と、やり方を変えた所(正直に)

| 項目 | やったこと |
| --- | --- |
| 準備 | `cd tools && npm ci` |
| ① 月次メンテ | `maintenance.js --full` を回したが、**直列だと 1 時間 33 分で全体の約 38% と分かり、全体 4 時間近く**かかる見込みだったので止めた。`run-checks.js --area all --parallel 3` に切り替えた。2 時間の上限で止まったので、済んだ 812 本を除いて **残りを分けて回し直した**(これも上限で、最後の「1本ずつ回し直し」は 8 本で止まった)。**よって `docs/ops/maintenance/latest.md` は書き換えていない**。検査の数は前月 1083 本 → 今月 1204 本(+121) |
| 時間切れ 6 | `audio/rhythm-loudness-check.js` ×2 組・`mode/rhythm-phrase-copy-check.js`・`novel/xmas-novel-body-box-check.js`・`success/success-layout-check.js`(900 秒)・`novel/xmas-text-wrap-browser-check.js`(元から)。3 並列の負荷のせいの疑いが強い(再現は未確認) |
| ② 撮り比べ・切り欠き | `visual-compare-check.js --head-only`(**34 画面・104 枚・すべて撮れた**・329 秒)。全文 `visual-compare.log`。画像は `tools/out/visual-compare/head/`(コミットしていない) |
| ④ 決まりの突き合わせ | 下 |

## 見つけた物(問題の大きい順)

### 高

| # | 画面・場所 | 起きること | 根拠 | 受け持ち |
| --- | --- | --- | --- | --- |
| H1 | 検査の道具(ランキング) | `tools/speed/home-weight-measure.js` が Supabase だけ差し替えて助手の中継(functions/v1)を差し替えていない → 回すと本物の AI を呼ぶ(費用が出る) | `ranking/breeder-level-table-check` NG | 開発部(道具)。早めに |
| H2 | 横向きの全画面(切り欠き) | 押す物が左右の切り欠きの帯に入る **38 件**。左 39px: モンヒロバトルの仕組み選び/クラシックのモード選択・対戦中(バトルの記録・零距離)・ヘルプの「閉じる」・曲えらび(モード選びへ戻る・ジャンル・並べ替え・助手の畳む)。右 35px: 仕組み選び(クラシック/タクティクス/クイック/ヘルプ)・曲えらび(お気に入り・決定・全国ランキング)・ヘルプ「ひとことを開く」。右 31px: クラシック対戦中の「ハイガード」。縦は ヘルプの「💊」下 30px と 曲えらび🔄横の「オプション」下 26px。**前月 H1(56 件)より減った**が、すべて「前からある」 | `visual-compare.log` | 開発部(共通の枠)・画面ごとは各部 |
| H3 | バトルの結果(WAVE結果) | iPhone 14 Pro 393×852 で「内訳が最も多いとき/少ないとき」とも画面を描けない(6 件 NG) | `battle/wave-result-layout-check` | バトル部 |
| H4 | 助手ライフ | 12 本が NG: `assistant-check`(吹き出しが共通部品でない・場面キーでも直接指定でも呼べない)・`assistant-chat-check`・`assistant-art-scenes-check`(350 秒)・`assistant-life-ux-check`・`ux3`・`life-battle-entry`・`assistant-masmon-cheer`(フレンドの登録編成が friend にならない)・`life-map-cheer`(ボタン 44px 以上・応援は canCheer が偽なら押せない)・`life-fullbody-edge`・`life-fullbody-pocket`・`art-content-box`(立ち絵の範囲の表が今の絵と合わない)。前月 H4・M10・M12 と同じ種類。**検査が古いのか画面が壊れているのかの仕分けが先** | `new-ng.txt` | 助手部 |

### 中

| # | 画面・場所 | 起きること | 根拠 | 受け持ち |
| --- | --- | --- | --- | --- |
| M1 | カードバトルの検査(ブラウザ) | `card-battle`・`card-foe-style`・`card-pvp`(893 秒)・`card-pvp-void`・`card-pvp-watch`・`card-shop-two-tabs`・`card-ai-deck`(593 秒)・`card-raid` の 8 本が NG。`card-icon-check`(`t.icon` を直接描く)・`card-rules-check` も NG(前月 M10 の続き)。**画面が壊れているか検査の操作が古いか未仕分け**(前月 M11 と同じ) | `new-ng.txt` | カード部 |
| M2 | モンヒロビート | `rhythm-listen-play`・`rhythm-multi-live-board`・`rhythm-debug-select`・`raid-jack-debug-browser`・`raid-jack-reward-browser`・`ja-wrap-beat-play` が NG。ほか `bgm-all-tracks`(audio の `bgm-nv-forgotten-tombs/insistent/iswear/snowfall.mp3` が BGM_TRACKS に無い)・`rhythm-newsong-checks-check`(`rhythm-lyric-cards-check`・`rhythm-scroll-fx-check` が束に入っていない) | 同上 | ビート部 |
| M3 | 曲 seasons_of_a_little_plaza | HELL が v3・v4 とも Lv.44 で、社長の値 Lv.38 の ±2 の外(前月 M3 のまま)。**配信中の譜面なので触らず報告のみ** | `mode/rhythm-hell-level-check` | ビート部 |
| M4 | 助手のお話(ハナウタ・ノート) | `flower3_2026_ep2/3/5/6/7/8` に `monsters` が付いている(ほかのお話には付けない決まり。前月 M4 のまま・1 話増えた) | `sorashido-story-check` | ビート部 / 助手部 |
| M5 | 戦力ランキング | 「すべて」タブが無い(前月 M5 のまま) | `power-ranking-check` | 開発部 |
| M6 | モンサク | `monsuc-portrait-only`・`monsuc-detail-shift`・`success-sound-check`(`56-monsuc-aidx.jsx` が `Audio_` を直接呼ぶ)が NG。`success-layout-check` は 900 秒で時間切れ | `new-ng.txt` | モンサク部 |
| M7 | 更新履歴(日時) | 12-07 23:15「バトルの技の演出と音を新しくし…」ほか **3 件が実際のコミット時刻より後**(実際 22:13)・並びが逆転 3 か所。他部の項目を日時だけ直すのは判断が要るので触っていない | `boot/changelog-order-check` | バトル部ほか(書いた部) |
| M8 | モンサクの既読の印 | `quiet-boot-seed-coverage-check`: お話の既読を手で書く検査(`crash-watch-check`・`rhythm-perf-gate` ほか)が共通の種を入れていない(前月 M9 と形が似る) | 同上 | 検査の持ち主 |
| M9 | そのほか画面の検査 | `frame-shop-browser-check`・`mermaid-browser-check`・`battle-text-cover-check`・`battle-tutorial-split-browser`・`quick-run-anywhere-browser`(231 秒)・`quick-chaos-check`(「クイックカードも共通のタイル」の assertion)が NG | `new-ng.txt` | 各部 |

### 低

| # | 画面・場所 | 起きること |
| --- | --- | --- |
| L1 | 検査の道具 | `promo/beat-stage-sync-check.js` は検査でなく道具が落ちている(`TypeError: paths[0] must be of type string`)。検査部で直す |
| L2 | 衛生チェック | 基準値が古く ⚠️(`60-app.jsx` 2.44MB・`rhythm-mode.js` 7.75MB・`changelog.js` 2.14MB・compiled 15.35MB・images 382MB・audio 425MB・movies 52MB)。`--update-baseline` の取り直しを検討。`compiled-check.yml` に `schedule:` あり(夜の検査 r1207-012 によるもの。AGENTS.md の「定期実行を足さない」と合うか確認) |
| L3 | 撮り比べ | `visual-compare-check.js` 本体は(比べる回し方では)819 秒で NG。**枝だけ撮る回し方(--head-only)では 104/104 枚撮れる** |

## 元から落ちている 56 本(開発部が整理中・参考)

`known-ng.txt` に名前だけ。今回の新しい NG ではない。

## 遊ぶ点検(4 班)

今回は回していない(依頼の範囲は全検査・撮り比べ・突き合わせ・画像)。

## 決まりの突き合わせ

| 見る物 | 結果 |
| --- | --- |
| 助手どうしの呼び方 | `callname-check`・`player-call-check`・`assistant-peer-check`・`assistant-call-honorific-check` すべて ✅ |
| 画面の文の漢字・「札」・ネタバレ・プレイヤー向けの言葉 | `ui-kanji-check`・`fuda-word-check`・`unreleased-assistant-hidden-check`・`player-words-check` すべて ✅ |
| CLAUDE.md の大きさ | `rules-index-check` ✅(14.6KB・上限ちょうど) |
| 更新履歴の日時 | M7(3 件の日時ずれ) |
| 12/07 の決めごと「新しい検査・手順は足さない」 | 今回は足していない。検査の本数は前月比 +121(12/07 以前に増えた分) |
| モンサクの移動ループ対策(r1207-003)・移動攻撃 | 台帳と画面側の突き合わせは未実施(`masmon-battle` の検査は `assistant-masmon-battle-row` が元から NG ほかは OK) |

## ゲーム内で使っていない画像

`node tools/image/unused-images.js`(前回と同じ道具)は **候補 572 枚(140.8MB)・要確認 9 枚**と出したが、**中身は誤判定**:
`assistant/fullbody` 206・`fullbody-view` 188・`stand-santa` 56・`stand-normal` 56・`stand-halloween` 24 ほか。`data/assistants.js`(`ASSISTANT_FULLBODY_VIEW` の出し分けと `stand-*` の表)が名前を組み立てて読んでいるのに、道具がそれを拾えていない(道具の古さ)。**前回の決まり(静的でも動かしても使っていないと確かめた物だけ)に当たらないので、何も移していない**(移した 0 枚・減った大きさ 0MB)。
次: 開発部(土台)が `tools/image/unused-images.js` を新しい名前の組み立てに合わせて直してから、改めて出す。

## 窓口へ(次にやること)

1. H1 の道具(本物の AI を呼ぶ恐れ)を開発部へ
2. H2 切り欠きを画面ごとに部へ振る(前月より減ったが 38 件)
3. H3・H4・M1・M2 は「検査が古い」か「画面が壊れている」かの仕分けを各部で
4. 画像の道具の見直し(開発部・土台)
5. 時間切れ 6 本は負荷の低いときに 1 本ずつ

## 再現

```
cd tools && npm ci
node tools/run-checks.js --area all --parallel 3 --skip-file <済んだ一覧> --json <出力>   # 全検査(2時間で止まるので分ける)
node tools/browser/visual-compare-check.js --head-only                                    # 撮り比べ
node tools/maintenance.js --hygiene-only                                                  # 衛生チェック
node tools/image/unused-images.js --no-write                                              # 使っていない画像の候補
```
