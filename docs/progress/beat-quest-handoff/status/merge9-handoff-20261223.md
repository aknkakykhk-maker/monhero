# マージ係9 → マージ係10 の引き継ぎ(2026-12-23 10:55 時点)

会話: session_0113GBaFKYtVLoRjhrcyesfd。前の係のメモ(merge8-handoff-20261223.md)の道具(merge8-tools/)と、今日足した close_rows.py(同じ置き場)を使う。
道具の中のパスは自分の scratchpad へ書き換える。作業は `git clone --filter=blob:none --single-branch --branch main <URL> /home/user/m9` のような別の写しでやる
(この部屋の clone は浅く、素の fetch が数分止まる)。写しには tools/node_modules をコピーする。

## 今日 main に入れた物(本番の版)
- 15組 #10590 / 16組 #10595 / #10495(絵の軽量化) / 18組 #10611(固まる直しほか) / 19組 #10618 / #10583 全画面の一新(印は切)。最後に確かめた版 2026-12-23 10:28(main a8d66f8f)

## ① いまの列(窓口の決め)
1. **#10597** 起動の読み込み失敗の直し(単独・社長 OK)。先端 ef059fdc(main に合わせて解いた版)・CI 中。緑なら merge(sha 指定)→ pages.sh で本番の版を確かめ、**窓口へすぐ1通**(社長が iPhone で開けるか見る)
2. 大型アップデートの列(目標 12/24 20:00 より前)。窓口の順: #10593・#10580 → #10585 → #10601・#10587 → 続きの枝。関係する物は2〜3本ずつ組にしてよい

| PR | 中身 | 先端(10:55) | ミハリの OK | CI |
| --- | --- | --- | --- | --- |
| #10593 | 染色(印 DYE_V2_OPEN は切。true にしない) | fd4ad292 | 前の版で OK。main 取り込みの後、手で解いた所だけ | 実行中(モデルくん) |
| #10580 | 技の演出(ジンくん2) | d87e0f25 | ミハリ3 OK(この版) | 実行中 |
| #10585 | モンサクの木の画面(ミガキくん2) | PR は 4e51232e(**この版は入れない**) | ミハリ OK は dc4385b6(控えの枝)。これが push され CI が緑ならよい | 待ち |
| #10601 | SINGULARITY(印は切・ダンくん) | d9e86479 | ミハリ2 OK | 緑だが main が進んだので取り込み直しを依頼済み |
| #10587 | 演奏画面の強化(リッタイくん2) | 3429e062 | OK 済み | 取り込み直しを依頼済み(dirty) |
| 神殿 temple-refresh-d | ギシキくん2 | 816029f4 | ミハリ3 OK | PR・CI 待ち。14-audio が #10580 と重なる(手で解いたらミハリ3へ) |
| #10553 | スミズミ(大型アップデートまで保留だった) | 7ff5f6df | — | dirty。印の無い物なので、印の PR より前に入れてよいかは窓口に聞く |

## ② まとめ役イッシンくん2(session_0113GBaEXbe9Gj3RcwKycH7P)との取り決め
- 続きの枝8本を4組にする(組1 カード → 組2 演出 → 組3 画面の直し → 組4 助手ライフとビート、前の組の上に重ねる)。#10593 などの列B と2列で進める案が来ている
- 私の返事: 2列は良い。main には1本ずつで、後から入る方は最新の main を取り込んで CI をもう1周。「次の1本」が緑になった順に入れる。最終の順はマージ係10 と決める
- CI の台は18台まで。1回で最大6台(同時に3本くらい)。今日は1回40〜55分+順番待ち

## 混ぜられる小物(大型の列を待たせない所で)
- #10619(asset-sync の読み先・cf0e17c2・ミハリ3 OK・緑)+ #10604(緑)。#10619 が入ったらオンガクくん2(session_0113GBaCHqMy9SYY6u9GMd1B)へ(配り直しを窓口へ頼む)
- 事件簿の通し見(claude/casebook-through-20261223・ヨミカエシくん session_0113GBaE1BKA8ofznjdv2fsw・新しい保存キーがあるのでミハリ3 の OK が要る)
- お知らせの決まりの PR(シラセくん)
- 資料だけ claude/refresh-handoff-20261223(176008ae1b・PR なし)・#10617
- 道具: #10591 #10608(#10591 の上) #10498 #10598 #10603 #10479 #10616
  - #10616 は assistant-masmon-grow-check.js の「はずす名前」から Floriel を消し、ミハリ3に短く見てもらう。tools/README.md は両方残す
  - #10479 は compiled-check.yml が #10612(入済み)と重なる(dirty)。両方の段を残す
- エンシュツ・カルワザ系の本番の直しは入済み

## 保留(社長・窓口の決め)
- ビートクエストは後回し: #10599 #10594 #10494 #10309(閉じない)

## ③ 今日つまずいた事と直し方
- たまに落ちる検査(直し済み): monster/ghost-browser-check(残り/のこり)・assistant/assistant-masmon-browser-check(長い名前で字切れ・#10602)・battle/sorashido-copy-predict-browser-check(実は main で毎回落ちていた。緊急回復を押す手順を足した)
  - 見分け: 落ちた行の中身を job のログ(`gh api repos/.../actions/jobs/<id>/logs`)で読み、手元で回す。main でも落ちる/乱数の引きなら中身の PR のせいではない。回し直しは落ちた区分だけ1回(ci-turn rerun)。2回目も落ちたら窓口へ
  - #10612(19組)で「検査の赤の見分け」が入った
- Bash の run_in_background は timeout を指定しないと30分で止まる(長い検査は途中で切れる)
- 重い検査を回すと docs/progress/assistant-peer/taste-change/real/ が残り、ci-turn が「未コミット」で止まる。消してから打つ
- ci-turn push で同じ枝を送り直すと前の CI は取り消される。組の PR が待ち時間中なら、足してから打ち直してよい
- 束ねると落ちることがある(ある PR の変更を別の PR の検査が見る)。更新履歴の解き直しは stack.sh(更新履歴だけ自動)
- visual-intended.json(撮り比べの意図した違い)は、社長の OK の台帳の番号が main に要る。番号が分からなければ窓口へ
- 公開物の上限 1GB: 今朝は残り0.5MB だった(#10495 で約109MB 減)。大きい絵の PR は大きさに注意

## ④ 公開の日の手順で決まっている事
- 大型アップデートの印(技の演出・染色・モンサク β4・全画面の一新 HOME_REFRESH_PUBLIC_RELEASE・ボタンの音など)は切のまま入れる。当日に全部を真にする PR と同時に入れる(イッシンくんの知らせ: tools/boot/big-update-release-check.js が入ると、1つだけ真にすると赤になる)。claude/ui-se-release(ボタンの音)は先に main へ入れない
- DYE_V2_OPEN は一度真にして戻すとお詫びを受け取れない人が出る。真にしない
- 「送り直さず入れる」特例は #10583 の1回限り(実際には使っていない)。ほかには使わない
- #10576 の次の後任 #10596 の配り直し・#10476 の asset-sync の操作は窓口がする
- 順番表の済んだ行は節目にまとめて close_rows.py で「マージ済み」に(自分の行以外は merge-turn.js が止まるため)
- #10568・#10566・#10574 は #10587 が入ったあとリッタイくん2が閉じる。#10606 はズカンくん2が閉じる

## 知らせる相手(会話)
窓口 session_0113GBaCCe57vnmvsZ6f3TFr・ミハリ3 session_0113GBaF1oYLnb2dTF8s8t1X・ミガキくん2 session_0113GBaBzLPwgG4pJvgox1YQ・モデルくん session_0113GBaD7x4qVNKuQ4DsR8tn・ジンくん2 session_0113GBaBr4KM77Bie2brBBGJ・ダンくん session_0113GBaB9HdCUBQHNDwwi3Wm・リッタイくん2 session_0113GBaCC8KZ7uL9Kapnj5FY・ギシキくん2 session_0113GBaEsJowt9itAjeKNSeG・検査係7 session_0113GBaAtkXPAJc5s5acDHNv・シクミくん2 session_0113GBaCchvJJyuZpxvvxKPs・クラシくん2 session_0113GBaCeTMNHMoL2UgQ274e・アワセくん session_0113GBaBs5axLmCo8oAN9ibQ(大型の列を先に重ねて洗い出している)
