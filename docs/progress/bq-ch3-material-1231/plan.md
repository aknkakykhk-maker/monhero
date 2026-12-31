# 宝箱の島を組み込む順番（案）

**第2章を先に確定する。** 本資料は島の試作を読んで作った。作業枝に main を取り込んでいない。本体の変更、公開の切り替え、保存の移行もしていない。以下は組み込む担当者のための手順。大きさは工数の実測値ではなく、同時に見直す範囲からの見込み。

## 比べた位置

| 役割 | 枝・版 |
|---|---|
| 今回の土台 | [claude/beat-quest-ch3-1227](https://github.com/aknkakykhk-maker/monhero/tree/bdd3e3bdb68f7f5119935f6596d27552e1946531)　`bdd3e3bdb68f7f5119935f6596d27552e1946531` |
| 第1章、道具、武器、続きからの基準 | [main](https://github.com/aknkakykhk-maker/monhero/tree/7cf0ee73f1294d8a93a6c05279c9a991828ff56a)　`7cf0ee73f1294d8a93a6c05279c9a991828ff56a` |
| 上の両枝の分かれ目 | `b4aeb99cfc3bb35dff8bf9f4d65509b4cc8214fe` |
| 港の特徴を比較した版 | [claude/bq-ch2-traits-1231](https://github.com/aknkakykhk-maker/monhero/tree/5dd89dd602e84c0f097a8b3204054812604609b9)　`5dd89dd602e84c0f097a8b3204054812604609b9` |

分かれ目から双方の変更パスを別々に取り、共通パスごとに「main の内容・分かれ目・島の内容」を別置きのファイルで `git merge-file -p` に渡した。出力は採用していない。次の「重なる」はこの比較で同じ箇所の編集が衝突したファイル。「同じファイル」は行の衝突は出ず、意味の照合が要るもの。第2章の確定後はその版で再比較する。将来の PR の競合表示を保証する一覧ではない。

## ぶつかる場所

部品は `monster-hero/src/parts/`。表の `39-…` はすべて `39-beat-quest-` で始まる。行の衝突があるファイルを先に列挙した。

| 範囲 | 重なるファイル | 採るものと、戻さないもの |
|---|---|---|
| 進行と記録 | `60-app.jsx`、`80-screen-rhythm-quest.jsx`、`81-debug-trials.jsx` | 統合先の初回・続き・回想・スキップ・武器受取の経路を起点に、島を試す印と章境界だけ足す。古い時間待ちと章の上限を持ち込まない |
| 話と敵の絵 | `39-beat-quest-story-stand.jsx`、`39-beat-quest-foe-look.jsx` | 第1章のト書き、手前の人物の位置、敵の絵と当たりの対応を維持し、島の絵・小道具・相手だけ加える |
| 戦闘 | `39-beat-quest-turn.jsx`、`39-beat-quest-battle.jsx` | 最も大きい箇所。港の判定、道具、演奏、技の予測・確定を先に残す。島の手下・山場・周回を区別し、予告と実計算を同じ分岐にする |
| 武器と編成 | `39-beat-quest-arm.jsx`、`39-beat-quest-arm-gift.jsx`、`39-beat-quest-arm-ui.jsx`、`39-beat-quest-gear-ui.jsx` | 装備できる形、贈り物の確定、技の詳細、道具枠を維持。島の専用武器の働き・名前・印だけ追加する |
| 周回・研究所 | `39-beat-quest-auto.jsx`、`39-beat-quest-auto-ui.jsx`、`39-beat-quest-farm.jsx`、`39-beat-quest-farm-ui.jsx` | 港の費用と素材を保持。第28・29話の鼓石指名、第30話の別抽選、島の修行先を島の条件で分ける |
| 育成・案内 | `39-beat-quest-force.jsx`、`39-beat-quest-talent.jsx` | 既存の総合力・アビリティを出発点にする。古い推奨値で上書きせず、最終の隊で再計測して表示を合わせる |
| 計測 | `tools/mode/beat-quest-measure.js` | 統合先の隊と装備を組み立てる手順に島の話数を足す。比較する両版で同じ隊と乱数を使う |

### 同じファイルを双方が編集したが、行の衝突が出なかった所

- `monster-hero/data/assistants.js` は特に注意。第1章は今の送り方、第2章は確定した港を使う。第3章の仮台本や古い広場が二重に残らないよう、章オブジェクト、章内話数、`out0` と `outEnd`、回想の出所を照合する。旧枝の全データ生成で他の章を巻き戻さない。
- `parts.json`、`13-bgm-and-rhythm-settings.jsx`、`39-beat-quest.jsx`、`39-beat-quest-ex-show.jsx`、`39-beat-quest-unique.jsx`。宣言順が正しく、島を閉じた時に曲・EX・専用武器・章選択に島の分が漏れないことを見る。
- `tools/mode/` の `beat-quest-farm-check.js`、`beat-quest-force-check.js`、`beat-quest-playthrough.js`、`beat-quest-story-place-check.js`。統合先の検査を残して島の条件を加える。試作の期待値で新しい章を判定しない。

### 直接ぶつからなくても対で見る所

- 島の新規部品は `39-beat-quest-island.jsx`（戦闘と素材）、`39-beat-quest-island-arm.jsx`（武器）、`39-beat-quest-island-stage.jsx`（舞台）、`39-beat-quest-island-story.jsx`（絵と演出）、`39-beat-quest-island-box.jsx`（箱）。既存の絵・音、参照する部品、読み込み順、島の検査を一緒に移す。組み上げた大きいファイルを手で直さない。
- 統合先の `39-beat-quest-story-act.jsx`、`-story-big.jsx`、`-story-sound.jsx` と `60-app.jsx` がト書き、送り、曲と環境音を分担する。`39-beat-quest-trip.jsx` の遠征に章台本の進行を足さない。
- `39-beat-quest-items.jsx`、`-items-ui.jsx`、`-resume.jsx`、`-weapon.jsx`、`-arm-can.jsx` と出発・戦利品を照合。新武器がまだない場合の候補を除く。敵の並びが変わると、同じ出発記録でも再開時の相手の照合で止まり得る。

## 一度に動かす範囲（全て案）

小は1つの機能に閉じる変更、中は画面とデータをまたぐ変更、大は進行・戦闘・受取の複数に効く変更。大の中でも表の順で分割し、各段階で試す印を切った状態に戻せるようにする。

| 順 | 規模 | 作業 | 次へ進む条件 |
|---|---|---|---|
| 先に港 | 中 | 港を先に入れた版で比較をやり直し、第1・2章の台本、通し、武器、道具、再開、強さの控えを取る | 第1章と港の変化を島の差と切り分けられる |
| 島を閉じたまま部品を足す | 中 | 新規部品と絵、音、読み込み順、試す入口、章と通し番号の対応 | 印を切ると元の章まで。入れると第20話の後から島へ進める。島の未解放時に装備や地図だけ先に開かない |
| 試作の筋をつなぐ | 大 | まず第21話だけ、地図→話→戦い→結果→地図。次いで第23話の練習、第28話の回想、第29・30話の箱、章末を通し、残りの話をつなぐ | 試作相当で保存・再読込・再挑戦を通す。戦闘にチェレが出ず、最後は「つづく」から研究所と周回へ戻れる |
| 語りと道中 | 中 | [台本](script.md) の送りを第21話で確定後、全話へ。[道中](road.md) の通常・箱・旧記録の分岐、次戦の絵を合わせる | 題字、ト書き、台詞の順、顔の有無、曲の戻り、回想、手下と箱の一致を確認。第22話の箱連続が消える |
| 受取と周回 | 大 | 素材と専用武器→槍→戦利品候補の順。新武器の有効・無効は別々に見る | 同じ勝利を二度数えない。港の素材・伝説に差がない。第28・29話の指名後に通常へ戻る。道具や武器が満杯でも戻れる |
| 戦い方 | 大 | [特徴案](bosses.md) を一体ずつ。砂・ふた→布団・助走・かご→殻・荷札・弓→競走・大波。予告と効果を同時に入れる | 予測と実行が一致し、通常技、EX、反撃、支援、先制、戦闘不能、短期決着、解除時の境目を再現できる。島以外へ影響しない |
| 読みやすさと再計測 | 中 | [現状写真](check.md) の同じ場面で前後を撮り、長い札・狭い画面・初回と再戦を比較。推奨値は最後 | 数値比較と写真を担当者に渡せる。公開の判断は別に残す |

## 組み込んだ版で要る検査

これは将来の確認表。今回の実行結果は [check.md](check.md) に分離した。検査名の `beat-quest-` は `tools/mode/` 配下の同名の `.js`。統合先だけにある検査も含む。

| 何を守るか | 道具と見る点 |
|---|---|
| ビルドと既存の章 | `node tools/build.js`、`check-syntax`、`undefined-reference-check`、`jsx-text-brace-check`、`render-error-check`。修正範囲の検査と最後の全体検査。島の印の入切で `beat-quest-ch1-lock-check`、`beat-quest-port-check`、`beat-quest-port-trait-check`、`beat-quest-port-rewards-check`。第1章の控えが古い時は先に統合先の変更理由を照合。失敗を消す目的で控えを作り直さない |
| 台本と移動 | `beat-quest-island-gate-check`、`beat-quest-island-story-check`、`beat-quest-story-place-check`、`beat-quest-story-tap-check`、`beat-quest-story-sound-check`、`beat-quest-story-skip-check`、`beat-quest-story-minions-check`、`beat-quest-trip-check`。開始直後の連打、速送り、閉じる、武器の受取がある場合、回想の第28話の出入り、もう一度遊ぶ場合を確認 |
| 箱と画面 | `beat-quest-island-box-check`、`beat-quest-island-stage-check`、`beat-quest-island-layout-check`。第23話の手本、第29話の詰める順、第30話の閉じた箱と岬で一つずつ／一括、途中再読込、回想は通常送り。第24・29話「勝利！」と第30話「鎮静！」、大波の通常・EX・決着の絵と発音を確認 |
| 戦闘と技 | `beat-quest-island-rules-check`、`beat-quest-island-turn-check`、`beat-quest-island-rig-check`、`beat-quest-island-arms-check`、`beat-quest-turn-check`、`beat-quest-arm-can-check`、`beat-quest-force-check`。各特徴の発動する直前・ちょうど・直後、技を選んで戻す時、役を兼ねる技、1体だけ生存、オートを足して見る |
| 保存と報酬 | `beat-quest-island-rewards-check`、`beat-quest-island-cost-check`、`beat-quest-farm-check`、`beat-quest-items-check`、`beat-quest-resume-check`、`beat-quest-resume-clock-check`、`beat-quest-commit-check` と派生検査。戦利品の受取前後・箱の途中・敗北後のやり直し、旧記録、満杯、読み書き失敗を比べる。保存名・中身の意味、ランキング計算・送信値を変えない。検査は外部送信を止めた状態で行う |
| 通しと見た目 | 検査用の第20話クリアから `beat-quest-playthrough` で第21〜30話を390×844・320×568・844×390。小さい縦と横は実機でも読む。旧版と同じ場面の前後写真をそろえる。第30話で次章を開かず、研究所、周回、回想、地図へ戻れることを別々に確認 |

### 強さの比較（案）

1. [引き継ぎの目標](../beat-quest-ch3-build-2026-12-27/HANDOFF.md) と [土台の計測表](../beat-quest-ch3-build-2026-12-27/balance.json) は基準を分ける。古い表の勝率を今の第2章から来た隊の勝率として使わない。`tuning/trial.patch` は比較用の試作。まとめて適用しない。
2. 第2章の確定版で `beat-quest-port-balance.js` と `--through` を再実行。隊・技・装備・道具・経験値・くじの位置を固定し、引き継ぎを照合してから `beat-quest-island-balance.js` と `--through` へ。島の道具は古い港の表と一致することを検査するため、差を調べずに期待値だけ差し替えない。
3. 枝の計測区分に合わせ、成績60・80・95％ × 周回なし・半分・目安。各話の物語と通しを、組み込み前、特徴を見ずに技を選ぶ、特徴を見て技を選ぶ、の条件で比較する。通常の演奏と全オートの周回は別表。隊別の勝敗、勝ちまでの番数とラウンド数、実時間、追加周回数、推奨総合力と実際の差を残す。計算から実時間を推定しない。
4. 目標は第1章の数字維持、第2章の終盤から第3章の中盤へ難しさをつなぐこと。成績60％で苦戦しても各話で1〜2周すると先へ行けるか、成績80・95％で周回を減らせるかを確認。狙いを外れたら、予告の早さ、対応する技の幅、効く期間の順に見直す。敵のライフ・攻撃をまとめて上げない。

### 土台から持ち越された失敗

[引き継ぎの「全部の検査」](../beat-quest-ch3-build-2026-12-27/HANDOFF.md) に記録された過去の失敗。今回の材料で直った扱いにしない。

- `assistant-check`、`assistant/kyuko-check`、`viewport-height-check`、`beat-quest-prologue-check` は、場面名の拾い方、送り、画面高、通し話数の読み込みをそれぞれ点検する。
- `beat-quest-commit-check`、`beat-quest-commit-chain-check`、`beat-quest-commit-chain-inherit-check`、`beat-quest-commit-guard-check`、`beat-quest-commit-craft-check` は港の受取処理と対で再現し、失敗した時の止まり方を見る。
- `boot/first-battle-offer-browser-check` と `beat-quest-island-layout-check` は単独でも測る。`visual-compare-check` の tate-2・pc-2・yoko-2 は比較相手の版を指定し、写真差を調べる。旧検査の残りも含めて統合先の全体検査を完走する。
