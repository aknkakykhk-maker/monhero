# 引き継ぎメモ: ミッションのランダム枠と遠征の数え方(2026-12-26・ミッションくん)

次の会話は、CLAUDE.md → `docs/depts/dev.md` → このメモ → [`mission-random-2026-12-26/README.md`](../mission-random-2026-12-26/README.md) の順に読む。

## 目的

デイリーとウィークリーの2枠ずつを、大変さを変えずに日替わり・週替わりのランダムにする。遠征の周もミッションに数える。月間勝利に勇者の証片を2個足す。

## 社長の言葉と決まり

元の頼み(r1223-938)「ついでにミッションの内容と報酬の見直しもよろしく」。下の決まりは窓口の便で受け取った物(社長の言葉そのままは台帳で見る)。

- r1223-947: 日2枠・週2枠。大変さは今のまま。全員同じ内容・続けて同じ物は出さない。回数は軽くしない(プロ3回・種族3回のまま)
- r1223-948: 遠征は受け取った周で数える。クイックを遊んだ数(月20回)も進む。勝った数は1日10勝まで。月200勝・プロ10回はそのまま
- r1223-949: 月間勝利の報酬に勇者の証片2個。ほかの報酬とダイヤは変えない。フレンドの週は「置き手紙3通、またはバトル30勝」
- r1223-977: 外すのは日も週もチャレンジ(候補には残す)・報酬は枠に付ける・切り替えは月曜の朝4時(12/28 に間に合わなければ、急がず 1/4)・証片は1月の分から
- r1223-978: 遠征の周は、戦った数に上限なしで数える
- 窓口(12/26): 日の「しっかり」の「または10勝」は15勝にそろえる。週は「遠征を3日、または自分でクイックを3回」

## まだ始められない・待っている事

- **`claimExpedition` は、遠征の担当 エンセイくん6(session_0113GBaCkeRGXfnkFyuLCxEA)の #11006 が main に入ってから触る。** 入ったら知らせが来る
- **「助手とふれあう」の直しは、社長の返事待ち**(窓口が聞いている)。作っておくだけにして、PR はまだ出さない。947 とは別の PR
- ヘルプくん(session_0113GBaBX83VnyAvrcALt5aD)が、ミッションのヘルプの「バトルのほか、モンヒロビート…」の段落に1文を足す。それを残して、ほかの段落を直す

## 触るファイルと関数

| 場所 | すること |
| --- | --- |
| `17-release-changelog-login-missions.jsx` | `DAILY_ROTATION_MISSIONS`・`WEEKLY_ROTATION_MISSIONS`・`missionDailyDefinitions`・`missionWeeklyDefinitions`・`missionMonthlyDefinitions`。決めた日付より前は今の表、その日付からは新しい表。`emptyMissionCounts` に足す数(ダンジョンの階・育成のターン・遠征で進めた勝ち)、`normalizeMissions` に遠征を受け取った日の一覧 |
| `60-app.jsx` | `saveMissionProgress` の表・`claimExpedition` の `saveMissionProgress('quickClear', …)` の並び・`missionGoOpen` と `goFromMission`(新しい行き先の開き方) |
| `52-mission-go.jsx` | `MISSION_GO_WAYS` に、ダンジョン・モンヒロサクセス・遠征を足す |
| `52-mission-daily-line.jsx` | `MISSION_DAILY_LINE_TASKS` と `missionDailyLineFacts` は曜日で引いている。枠1の候補から引く形へ。中継役は `{task}` `{reward}` の穴に入れるだけ |
| `39-rhythm-dungeon.jsx`・`56-monhero-success-main.jsx` | 階のクリア・ターンが進んで保存できた所で `missionNotify`。場所の見当だけで、まだ試していない |
| `help.js`・`changelog.js` | ミッションの項目と、お知らせ1件 |

- 枠1の id は今の `daily_rotation`・`weekly_rotation` のまま、枠2に新しい id を付ける。期間の境目で替わるので、受け取り済みの記録とぶつからない。
  週替わりには `weekly_market`・`weekly_daily_claims` の id も残っている
- 既存の保存キーの名前と意味は変えない。無い古い保存は0・空の一覧で読む
- 「自分でクイック」は、今の `quickClears` では遠征と分けられない。遠征で進めた数を別に持って引くなどが要る

## 選び方の式(試して動いた形)

候補を1回ずつ並べた袋を、番号を種にした並べ替えで作り、順に使う。枠1は袋の境目で前と同じなら入れ替え、枠2は「枠1と同じ遊び・前の回と同じ遊び」が0になる並びを200通りまで探す。
日3,650回・週520回で、続けて同じ物0・同じ遊びの重なり0だった。候補を足し引きしたら、同じ試しを検査として回す。

## 分かった事

- 「助手とふれあう」が勝手に進む原因: `56-assistant-peer.jsx` の `assistantPeerMarkShown` が、ホームで会話の印が付いただけ・ほかの画面で自動で流れただけでも `assistantLifeAddPlay('peer')` を呼び、`assistantTouch` を数える。
  直す案: 自動の分は数えない。印を押して会話を見たら数える。助手ライフで見守る・誘う・渡すは今のまま
- `git worktree` は禁止。直す前の版を撮るには、変更を退避し、何か1文字だけ変えて `node tools/build.js`(変更が0だと、浅い履歴では組み立てが止まる)
- 検査は `boot/mission-check.js`・`boot/mission-renewal-check.js`・`boot/mission-count-coverage-check.js`・`boot/mission-go-check.js` が定義の形を見ている
- 端末の時計の話は、窓口が預かった。今回は入れない

## 仕事1(「行く ▶」)

PR #11007。前の会話が、ミハリくん34の確認・CI・公開後に本番で1つ押す確かめまで見る。main に入ってから 947 を始めると、`go` の書き方がそのまま使える。

## 次の1手

1. main に #11007 と #11006 が入ったかを見る(`node tools/ctx.js who` で遠征の担当も確かめる)
2. `node tools/ctx.js take` で 947〜949 を取る
3. 時間の手がかりが無いカードとモンヒロサクセスを実際に遊んで測り、回数を窓口へ
4. 選び方と定義 → 数え方 → 画面の順に作り、前後の写真(縦390・縦320・横844・広い1000)を窓口へ。保存の数え方を触るので、ミハリの確認が必須
