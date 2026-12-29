# 実測｜どの時計で30分を測るか

2026年12月28〜29日。時刻は日本時間、所要は分:秒（60分以上も分）。GitHub Actions の直近100回を12/29 20:17頃に取得し、台数別・成否別に例を抽出。成功した main の push はこの窓の全19件。調査のための起動はゼロ。[明細](runs.csv)と[公開側](main.csv)の時刻は UTC。

## 準備から本番まで

準備は引き継ぎ枝の[順番表](https://github.com/aknkakykhk-maker/monhero/blob/e52c572ea10ca800555cef4f7a56f1e2217ac5f2/docs/progress/beat-quest-handoff/queue/merge.md)の「準備日時」（分単位）。最初に直しができた時刻の代理で、最終コミットの時刻とは違う。終了は deploy のログに出る「OK: 本番は」の秒未満を切り捨てた時刻。PR の head と検査の head、取り込みと main の SHA を対応づけた。表の「検査」は最終の個別 PR 検査。「その後」は検査終了から取り込みまでの全時間で、理由が取れない部分を人待ちと決めつけない。

|案件|準備|検査開始→終了|検査|その後|取り込み→本番確認|公開所要|検査開始から|準備から|
|---|---|---|---:|---:|---|---:|---:|---:|
|12/28 [#11272](https://github.com/aknkakykhk-maker/monhero/pull/11272) → 束 #11274|15:47|15:49:08→16:14:08|25:00|89:17|17:43:25→[17:51:38](https://github.com/aknkakykhk-maker/monhero/actions/runs/52259147741/job/161612233641)|8:13|122:30|約125分|
|12/29 [#11293](https://github.com/aknkakykhk-maker/monhero/pull/11293)|14:20|15:00:25→15:19:54|19:29|0:45|15:20:39→[15:29:26](https://github.com/aknkakykhk-maker/monhero/actions/runs/52463553727/job/162301645582)|8:47|29:01|約69分|
|12/29 [#11294](https://github.com/aknkakykhk-maker/monhero/pull/11294)|不明|15:57:19→16:05:15|7:56|2:07|16:07:22→[16:15:29](https://github.com/aknkakykhk-maker/monhero/actions/runs/52470035637/job/162322649768)|8:07|18:10|不明|
|12/29 [#11291](https://github.com/aknkakykhk-maker/monhero/pull/11291)|不明|16:16:32→16:56:25|39:53|74:39|18:11:04→[18:19:57](https://github.com/aknkakykhk-maker/monhero/actions/runs/52488467277/job/162384770320)|8:53|123:25|不明|

- #11272 は直前の main（205efe8b9）には先端 3975c6eba3 が無く、束（9360e9089）に含まれることを compare で確認。89:17 の内訳は束の開始まで 75:31、束の検査 12:32、取り込みまで 1:14。束を待つために75分費やしたかは不明。
- #11293 は準備の約1分後に[初回](https://github.com/aknkakykhk-maker/monhero/actions/runs/52455745665)が始まり20:35で効果音の検査が赤。次の開始まで18:35（待ち方の修正を含む）。最終回だけで達成にするとこの39:10が消える。
- #11291 は検査を仮にゼロにしても83:32。取り込みから build 開始まで0:11、build 8:01、受け渡し0:07、deploy 開始から本番確認まで0:34。#11295 は公開の合図が必要な別案件。本番までの実績には数えない。
- [main の19回](main.csv)は作成→実行全体終了の中央値8:53、遅い側の90%点10:05（昇順18番）、範囲6:54〜10:19。本番確認の代理で、片づけも含み得る。上の4件の公開所要とは区間が異なる。

## PR のどこが長いか

最後に終了した実働台を1台選び、実行作成→台開始→検査ステップ開始→同終了→実行終了に切る。準備には取得・依存導入・各台の組み立てが入る。後処理には判定、結果転送、集約待ち、集約、終了処理が入る。build と site-compare は同時進行で足さない。件数は分割後の選択数。

|実行（クリックで記録）|台 / 本数¹|開始待ち|準備|検査|後処理|計|並行 build / 照合|結果|
|---|---:|---:|---:|---:|---:|---:|---:|---|
|[#11275 資料](https://github.com/aknkakykhk-maker/monhero/actions/runs/52261921590)|2 / 405|0:13|2:52|1:01|0:24|4:30|4:01 / 0:39|緑|
|[#11294](https://github.com/aknkakykhk-maker/monhero/actions/runs/52468600402)|4 / 469|0:07|3:07|4:15|0:27|7:56|5:27 / 5:13|緑|
|[#11293](https://github.com/aknkakykhk-maker/monhero/actions/runs/52460801064)|4 / 563|0:08|3:42|15:14|0:25|19:29|5:39 / 5:09|緑|
|[#11291](https://github.com/aknkakykhk-maker/monhero/actions/runs/52471346404)|4 / 819|0:08|6:48|32:25|0:32|39:53|6:52 / 5:29|緑|
|[#11295 bcafed5](https://github.com/aknkakykhk-maker/monhero/actions/runs/52470673803)|4 / 933|0:58|4:12|55:16|0:29|60:55|5:08 / 5:18|NG 21、時間切れ1|
|[#11295 b9a2a1f](https://github.com/aknkakykhk-maker/monhero/actions/runs/52480254181/attempts/1)|4 / 934|0:08|4:21|46:56|0:58|52:23|6:31 / 4:29|赤1、初回のみ|
|[#11295 a35ad48](https://github.com/aknkakykhk-maker/monhero/actions/runs/52493806168)|4 / 1,002|0:07|3:45|46:13|0:21|50:26|5:41 / 4:16|赤1|
|[束142](https://github.com/aknkakykhk-maker/monhero/actions/runs/52288788464)|8 / 850|0:08|3:40|19:57|0:31|24:16|5:10 / 4:16|赤1|
|[束143](https://github.com/aknkakykhk-maker/monhero/actions/runs/52302711383)|8 / 742|0:09|3:45|13:22|0:27|17:43|6:31 / 5:13|緑|

¹ 実働台数 / 全台合計の本数。資料の照合欄は準備等だけで実照合なし。b9a2a1f は初回集約終了で区切った。2回目は3番だけ再開し16:07で中止、他台の開始・終了は初回と同じ。実行全体の70:23を初回に付けない。8台の束は検査内容が違うため、4台との差をそのまま効果にできない。

## 1,002本を分解する

[集約ログ](https://github.com/aknkakykhk-maker/monhero/actions/runs/52493806168/job/162426041504)は結果1,002、OK 1,001、NG 1、欠け・時間切れ・省略ゼロ。既存の上限で名前だけが当たった573本は夜側。今回の案でこの境界は動かさない。下は[各コマンドの秒数](checks.csv)の合算。並行部分は4組のうち合計が最大の組。起動・丸め等で台の報告値とは少しずれる。

|台とログ|本数|並行部分（秒）|元から単独|やり直し|台の報告|最長の1本|
|---|---:|---:|---:|---:|---:|---|
|[1](https://github.com/aknkakykhk-maker/monhero/actions/runs/52493806168/job/162398344931)|245|1,967.2|427.5|66.2|41:01|rhythm-multi-spectate-start 281.1秒|
|[2](https://github.com/aknkakykhk-maker/monhero/actions/runs/52493806168/job/162398344945)|252|2,586.1|72.9|106.4|46:05|beat-quest-trip 510.2秒|
|[3](https://github.com/aknkakykhk-maker/monhero/actions/runs/52493806168/job/162398344684)|249|1,885.4|290.7|0|36:17|tactics-ex-skills-browser 322.8秒|
|[4](https://github.com/aknkakykhk-maker/monhero/actions/runs/52493806168/job/162398344886)|256|1,955.6|276.8|412.4|44:05|life-chip-over-strip 462.2秒|

1番の末尾は8:14、4番は11:29、最後に終わった2番は2:59。1番の武器持ち替えが赤。2番の最後は効果音の再検査で緑。**1番だけを8分縮めても全体の短縮はゼロ**。2番の準備225秒中160秒は配信対象と照合表の作成。集約ジョブは11秒。

### 検査だけを直した直後

[次の先端 cfc2dc7](https://github.com/aknkakykhk-maker/monhero/actions/runs/52502243667) は武器持ち替えの検査1ファイルだけを変更。19:35:26に検査が始まり、1番は20:20:51、2番は20:26:38、4番は20:18:19に成功。20:29の追加照会時点で3番が実行中だった。すでに53分を超えたが、完了前のため上の14回と試算からは除外。変更ファイルが少なくても、前回と別の先端では再び時間がかかる例。

### 再集計の手がかり

- [runs.csv](runs.csv) は抽出14回。Actions の run と attempts/1/jobs、merge_job の「広い検査」行から取得。shard_seconds は台番号順の内部秒数、last は終了が最後の実働台。start_s + prep_s + check_step_s + tail_s = total_s。併記した3ジョブは各々の長さ。実行とログは https://github.com/aknkakykhk-maker/monhero/actions/runs/ に run、次に /job/ と job 番号を続ける。
- [checks.csv](checks.csv) は上記4ログの「組」「1本ずつ」の初回と「1本で回し直し」を引数込みで突合。retry_s が正の5件はすべて再検査OK。prior_OK_s は直前の b9a2a1f 初回（ジョブ 162352779168、162352779162、162352778959、162352779013）で初回OKだった同名分のみ。空欄は未知。ログの本文・個人情報は収録しない。
