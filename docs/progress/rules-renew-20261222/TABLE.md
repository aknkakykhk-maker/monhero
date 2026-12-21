# 決まりの表(2026-12-22 の一新)

1行に1つ。`rules.tsv` から作った(`node docs/progress/rules-renew-20261222/check.js`)。「残す・まとめる・変える・足す・聞く」の行は、いまの場所にことばがあることを確かめてある。


## 会話

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| 会話・報告・コミットは日本語 | CLAUDE 会話言語・CONVERSATION・newsession | まとめる | 3か所に同じ文 | フック japanese-only-check | CLAUDE.md |
| 返事待ちは選択式(おすすめを先頭) | CLAUDE・錠 | 残す | 社長の決め | rules-index-check | CLAUDE.md |
| 許可の画面の前に何の許可かを日本語で言う | CONVERSATION | 残す | 社長の決め 10/11 | 人 | docs/rules/DECISIONS_NOW.md |
| いちいち謝らない | CONVERSATION | 残す | 社長の決め 10/11 | 人 | docs/rules/DECISIONS_NOW.md |
| 用語で書く(「育てた子」は台詞だけ) | CLAUDE・TERMS | 残す | 社長の決め 11/13 | 検査 monster-ko-check ほか | docs/rules/TERMS.md |
| 社長には画面の正式名で書く・時刻は日本時間 | 台帳 | 残す | 社長の決め 12/8・12/6 | 人 | docs/rules/DECISIONS_NOW.md |
| 質問の窓を1行に縮める・本文に ABCD | 台帳 r1205-034 | やめる | 12/5 に社長が取り消し済み。1枚には載せない | — | — |

## 始め方

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| brief・dept・decisions・todo を打つ | CLAUDE・AGENTS・README・依頼文・手引き | まとめる | 5か所に同じ一覧。CLAUDE.md の1か所に | team-tools-check | CLAUDE.md |
| 新しい会話は台帳の決めを引き継ぐ | 台帳・CLAUDE | 変える | 台帳の古い行ごと出すのをやめ、いま効いている物だけの1枚を出す | decision-lock-check | docs/rules/DECISIONS_NOW.md |
| 社長が決めたらその場で台帳に1行 | CLAUDE・手引き | 残す | 社長の決め | requests-check | CLAUDE.md |
| 進め方の決めは全部、錠の表にも足す | DECISION_LOCKS・CLAUDE | 変える | 68件中32件は「人が守る」でことばを見るだけだった。1枚に番号があれば足りる。道具で守れる物だけ錠 | decision-lock-check | docs/rules/DECISION_LOCKS.md |
| README・PROJECT_CONTEXT・DEVELOPMENT・KNOWN_ISSUES・tools/README を最初に読む | AGENTS・DEVELOPMENT 2・codex | やめる | 合わせて約300KB。辞書として節だけ引けば足りる | — | AGENTS.md |
| 同じ仕事が無いか確かめて取る | (新) | 足す | 12/21 に3回、同じ仕事を2つの会話がやった | board-check | AGENTS.md |
| 役の名前から今の会話を引く | (新) | 足す | 止めた会話へ知らせが行き続けた | board-check | AGENTS.md |

## 進め方

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| 動作の確かめは社長がする・見る所を伝える | CLAUDE ①・FLOW | まとめる | 2か所 | rules-index-check | CLAUDE.md |
| 聞かずにコミットから公開まで | CLAUDE ②③・FLOW・台帳・スキル | まとめる | 4か所 | rules-index-check・錠 | CLAUDE.md |
| 「コミットしないで」等の指示が優先 | CLAUDE ② | 残す | 安全 | 人 | CLAUDE.md |
| ぶつかりで断られても止めない | CLAUDE ③・FLOW・AGENTS | まとめる | 3か所 | rules-index-check | CLAUDE.md |
| 止まるときは誰の何を待つかを書いて窓口へ | (新) | 足す | #10424 とホームの刷新が思い込みで止まった | board-check | CLAUDE.md |
| 手元と本番のどちらを見るかを書く | CLAUDE ④・FLOW | まとめる | 2か所 | rules-index-check | CLAUDE.md |
| 質問には答えるだけ・重い調査は先に確認 | CLAUDE ⑩・SCOPE・台帳 | まとめる | 3か所 | rules-index-check・錠 | CLAUDE.md |
| 仕様・数字・遊び方・保存の形は案を窓口へ | NEW_DEPT_BRIEF・AGENTS・手引き | まとめる | 3か所 | rules-index-check | AGENTS.md |
| 社長が決めた言葉や値を変える前に窓口へ | NEW_DEPT_BRIEF | 残す | 社長の決めを守る | 人 | AGENTS.md |
| ほかの部のファイルは先に窓口へ | NEW_DEPT_BRIEF・手引き | 残す | ぶつかりを防ぐ | 人 | AGENTS.md |
| 社長が用意した絵・素材はそのまま使う | スキル・台帳 | 残す | 社長の決め | rules-index-check | AGENTS.md |
| 2回直して駄目なら窓口へ | CLAUDE ⑪・依頼文・MODEL_ROUTING | まとめる | 3か所 | 人 | CLAUDE.md |
| 不具合は同じ種類を洗い出して検査まで | 台帳 r1207-012 | 残す | 社長の決め | 人 | docs/rules/DECISIONS_NOW.md |
| モンヒロビートの直しは先に社長に聞く | 台帳 r1119-036 | 残す | 社長の決め(聞く) | 人 | docs/rules/DECISIONS_NOW.md |
| モンサクの画面は公開前に止め絵を見せる | 台帳 r1208-008 | 残す | 社長の決め | 人 | docs/rules/DECISIONS_NOW.md |
| 待って会話を終えない | PATROL・依頼文 | 残す | 12/5 に50分止まった | フック no-idle-wait | docs/rules/PATROL.md |
| 部はサブエージェントを使わない | 台帳・依頼文 | 残す | 社長の決め | フック no-subagent-in-dept | docs/rules/DECISIONS_NOW.md |
| 作業はリポジトリの中だけ | 台帳・依頼文 | 残す | 社長に許可の画面が出る | 錠 | docs/rules/DECISIONS_NOW.md |
| 譜面の比べは /tmp に worktree を作る | SCOPE | 変える | 上の決めと逆だった。tools/out/ の中に作る | — | docs/rules/CHART_ENGINE.md |
| 部は send_message を使わず最後の発言に書いて止まる | 台帳 r1119-015・依頼文・handoff | 変える | 許可の画面が出たため。会話を auto で作るようにして出なくなった(r1119-086)。済んだ時と止まった時だけ窓口へ送る | team-tools-check | tools/team/newsession.js |
| 報告は自分の部の部長へ・部長が社員に割り振る | ORGANIZATION・NEW_DEPT_BRIEF | やめる | 10/27 の会話の番号のまま。今は窓口が担当へ直接頼む | — | — |
| 報告の1行目に【報告】の印 | PATROL・依頼文 | 残す | 見回りが読む | team-tools-check | docs/rules/PATROL.md |

## 更新履歴・ヘルプ・見た目

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| 更新履歴とヘルプの両方を直す | CLAUDE ⑤・AGENTS・DEVELOPMENT・CHANGELOG_HELP・スキル | まとめる | 5か所。本文はスキル | help-coverage-check | CLAUDE.md |
| 日時は実時刻(JST) | 同上 | まとめる | 同上 | changelog-order-check | CLAUDE.md |
| プレイヤー向けの文・敵の数字を書かない | 同上 | まとめる | 同上 | player-words-check | CLAUDE.md |
| 正式名称(モンヒロビート) | 同上 | まとめる | 同上 | rules-index-check | CLAUDE.md |
| デバッグ・道具だけの変更は載せない | 同上・SCOPE | まとめる | 同上 | rules-index-check | CLAUDE.md |
| 助手の告知は大きい追加だけ | CHANGELOG_HELP・スキル | まとめる | スキルに1か所 | assistant-update-notice-check | .claude/skills/changelog-help-update/SKILL.md |
| お知らせの文は公開前に窓口が見る | スキル 8・台帳 11/7 | 残す | 社長の決め。スキルの中の「聞かずに最後まで」と食い違っていたのを直した(聞く) | 人 | .claude/skills/changelog-help-update/SKILL.md |
| 画面を作る前に ui-rules | CLAUDE・手引き | 残す | 社長の決め 12/5 | 人 | CLAUDE.md |
| 見た目が変わる仕上げは公開前に社長へ | 台帳 11/13・手引き | 残す | 社長の決め(聞く) | 人 | docs/rules/DECISIONS_NOW.md |
| 画面の文は漢字で | 台帳・依頼文 | 残す | 社長の決め | ui-kanji-check | docs/rules/DECISIONS_NOW.md |
| 撮り比べの違いを見る | depts/README・BUILD_CHECKS | 残す | 直していない画面の崩れを止める | visual-compare-check | docs/rules/BUILD_CHECKS.md |

## ビルドと検査

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| 編集元は parts・生成物は直さない | CLAUDE・DEVELOPMENT・BUILD_CHECKS | まとめる | 3か所 | build.js --check | CLAUDE.md |
| build.js と run-checks --changed を通す | CLAUDE・AGENTS・DEVELOPMENT | まとめる | 3か所 | CI | CLAUDE.md |
| 必ず入る4つの検査 | CLAUDE・BUILD_CHECKS | 残す | 白い画面を止める | run-checks | CLAUDE.md |
| 検査を消さない・緩めない | CHANGELOG_HELP・台帳 | 残す | どこにも通しで書いていなかった | rules-index-check | CLAUDE.md |
| 検査の書き方(古くなりにくく) | BUILD_CHECKS | 残す | 実例つき | check-drift | docs/rules/BUILD_CHECKS.md |
| 自動のブラウザは本物の Supabase へ書かない | BUILD_CHECKS | 残す | ランキングに300行入った | ゲーム側で止める | docs/rules/BUILD_CHECKS.md |
| 演奏の重さは夜に比べる | RHYTHM_PERF_GATE | 残す | 社長の決め | nightly-perf | docs/rules/RHYTHM_PERF_GATE.md |

## 保存データ・ランキング・SQL

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| mh_* を改名・削除・意味変更しない | CLAUDE ⑦・AGENTS・SAVE_DATA_RULES・手引き | まとめる | 本文は CLAUDE.md の1か所。弱めていない | saved-value-lock-check・gate | CLAUDE.md |
| 保存・ランキングを指示なしに消さない | 同上 | まとめる | 同上 | gate | CLAUDE.md |
| 新しいキーに足す | 同上 | まとめる | 同上 | gate | CLAUDE.md |
| 読み込みは既定値を通す・型を確かめる | 同上 | まとめる | 同上 | gate | CLAUDE.md |
| 移行は一度きり・フラグを持つ | 同上 | まとめる | 同上 | gate | CLAUDE.md |
| 破壊的な変更は先に確認 | 同上 | まとめる | 同上 | rules-index-check | CLAUDE.md |
| 対象外の遊び方は自己ベストも上書きしない | 同上・手引き | まとめる | 同上 | rules-index-check | CLAUDE.md |
| 画面の文と同じ文字列の値に気をつける | SAVE_DATA_RULES | 残す | #4623 で壊れた | saved-value-lock-check | docs/rules/SAVE_DATA_RULES.md |
| SQL は窓口が聞かずに流す | CLAUDE・台帳・手引き | 残す | 社長の決め | 錠 | CLAUDE.md |
| SQL を社長に流してもらうときの出し方 | CLAUDE ⑦ | やめる | 「社長に流させない」(10/22)と逆の決まりが並んでいた | 錠 | docs/rules/DECISIONS_NOW.md |

## 公開

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| 必須6件が全部通ったときだけマージ | AGENTS | 残す | 中身は同じ。書き方だけ短く | ship・rules-index-check | AGENTS.md |
| main を取り込んだ最終版で検査し直す | AGENTS・CLAUDE | 残す | 同上 | ship | AGENTS.md |
| 順番表は処理中1件 | AGENTS・PATROL | 残す | 同上 | merge-turn-check | AGENTS.md |
| 直接 push・強制 push・迂回の禁止 | AGENTS | 残す | 安全 | rules-index-check | AGENTS.md |
| main の履歴を書き換えない | AGENTS・DEVELOPMENT | 残す | 安全 | rules-index-check | CLAUDE.md |
| 古い PR をそのまま入れない | CLAUDE ⑧・AGENTS・依頼文 | まとめる | 3か所 | rules-index-check | CLAUDE.md |
| マージするのは自分の PR だけ | NEW_DEPT_BRIEF・依頼文 | 残す | 取り違えが3回あった | ship | AGENTS.md |
| 作り手がマージまで(コーデックス・ぽっけも) | AGENTS | 変える | 12/21 の社長の決め「外の AI は作るだけ。検査とマージはクロード」に合わせた | rules-index-check | AGENTS.md |
| Codex 作業ルール(重なる12行) | AGENTS | まとめる | 上の流れと重なる分を外し、403 のときの動きなどだけ残した | 人 | AGENTS.md |
| yml は2つだけ・on: を書き換えない | AGENTS・CLAUDE・DEVELOPMENT | まとめる | 3か所 | maintenance.js | AGENTS.md |
| 枝の名前・PR は当日中に決める | AGENTS | 残す | たまるのを防ぐ | stale-branches | AGENTS.md |
| 0000-RUN の一時の枝 | AGENTS | まとめる | 3行を1行に。ChatGPT の通常チャットだけ | 人 | AGENTS.md |
| 台帳は記録する担当1人・番号を振り直さない | AGENTS | 残す | 番号の重なりを防ぐ | requests-check | AGENTS.md |
| 作り方の一般論(縦横比・React の effect・音の二重再生など9行) | AGENTS・DEVELOPMENT | まとめる | 今のモデルなら言わなくてもできる。守る端末と制約だけを1行に | 各検査 | AGENTS.md |
| 公開の印は社長の合図まで切 | AGENTS・スキル | 残す | 社長の決め | gate | CLAUDE.md |
| API キー・合言葉・個人の情報を書かない | NEW_DEPT_BRIEF・DEVELOPMENT・依頼文 | まとめる | 3か所を CLAUDE.md に(毎回読まれる所へ上げた) | rules-index-check | CLAUDE.md |
| ミハリの確認は新機能・保存・ランキングだけ | CLAUDE・REVIEW_GATE・手引き | 残す | 社長の決め | gate | docs/rules/REVIEW_GATE.md |

## モデル・会話の区切り

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| Fable は社長の許可なしに使わない | MODEL_ROUTING・台帳 | 残す | hq・kensa・REVIEW_GATE に「決まりの3つなら使ってよい」が残っていて逆だった。3か所とも消した | 錠(逆のことば)・team-tools-check | docs/rules/DECISIONS_NOW.md |
| 種類が分からない仕事は sonnet から | CLAUDE ⑪・MODEL_ROUTING | 変える | 11/19 の社長の決め(軽微な物以外は opus)と道具は opus。文だけ古かった | team-tools-check | docs/rules/MODEL_ROUTING.md |
| 安いモデルは品質が落ちない仕事だけ | MODEL_ROUTING | 残す | 社長の決め | team-tools-check | docs/rules/MODEL_ROUTING.md |
| 窓口は要約してよいかを社長に聞く | CLAUDE ⑪・SESSION_HANDOFF・フック | やめる | 12/18 の社長の決め「要約の質問なくしていいや」。フックは今日まで聞く形の知らせを出していた | 錠・compact-check | docs/rules/DECISIONS_NOW.md |
| 部は要約せず引き継ぎメモで替える | CLAUDE・SESSION_HANDOFF | 残す | 社長の決め | フック・錠 | docs/rules/SESSION_HANDOFF.md |
| 作業の途中で替えない | SESSION_HANDOFF | 残す | やりかけを失わない | rules-index-check | docs/rules/SESSION_HANDOFF.md |
| 大きいファイルを開かない | CLAUDE ⑨・AGENTS・CONTEXT_BUDGET | まとめる | 3か所(AGENTS の8行は CLAUDE.md を指すだけに) | rules-index-check | CLAUDE.md |

## 場面が限られるもの

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| 新曲はスキルで最後まで・聞くのは難易度だけ | RHYTHM_SONG・スキル・手引き | まとめる | 本文はスキル | rules-index-check | .claude/skills/rhythm-song-add/SKILL.md |
| 配信中の譜面・解析を作り直さない | SCOPE・mode/CLAUDE・手引き | まとめる | 本文は tools/mode/CLAUDE.md | rhythm-released-chart-lock-check | tools/mode/CLAUDE.md |
| イベント対象曲は開催中に触らない | RHYTHM_EVENT・data/CLAUDE・手引き | まとめる | 本文は data/CLAUDE.md | rhythm-chart-switch-check | monster-hero/data/CLAUDE.md |
| 音量は -14 LUFS / -1 dBTP | ASSETS・images と audio の CLAUDE・スキル | まとめる | 同じ本文を images 側にも置いていた | rhythm-loudness-check | monster-hero/audio/CLAUDE.md |
| ジャケット 512×512・音源 128kbps にそろえる | images と audio の CLAUDE・ASSETS | やめる | 11/15 の社長の決め「画質・音質を下げない」と逆の表が残っていた | rules-index-check | monster-hero/images/CLAUDE.md |
| 顔アイコンは A〜D の案で選んでもらう | NEW_DEPT_BRIEF・ASSETS・手引き | 残す | 社長の決め | 人 | monster-hero/images/CLAUDE.md |
| モンサクは REF-MAP の実物を見てから | 手引き(4部) | 残す | 社長の決め。窓口の手引きからは外した(作らないため) | 錠 | docs/depts/dev.md |
| 呼び方・用語・助手の足し方・譜面の作り方・検査の中身 | CALL_NAMES・TERMS・ASSISTANT_ADD・CHART_ENGINE・BUILD_CHECKS | 残す | 必要なときだけ開く本文。立ち上がりでは読まない | それぞれの検査 | docs/rules/README.md |

## 窓口だけ

| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |
| --- | --- | --- | --- | --- | --- |
| 頼みは追跡表で完了まで追う | 台帳・手引き・CLAUDE | 残す | 社長の決め | requests-check | docs/rules/DECISIONS_NOW.md |
| 聞く前に台帳を引く | 台帳・手引き | 残す | 社長の決め | requests-check | docs/rules/DECISIONS_NOW.md |
| 表は PNG で見せる | 台帳・手引き | 残す | 社長の決め | フック hq-table-as-image | docs/rules/DECISIONS_NOW.md |
| 止め絵の5つの点検 | REQUEST_TRACKING・手引き | 残す | 社長の決め | still | docs/depts/hq.md |
| カゲあつくんに先に見てもらう | 台帳・手引き | 聞く | 今も動いているか分からない。答えが出るまで残す | 人 | docs/rules/DECISIONS_NOW.md |
| 同時に進める仕事は3〜5つ | 台帳・手引き | 聞く | 最近はもっと多くの会話が動いているように見える。答えが出るまで残す | 人 | docs/rules/DECISIONS_NOW.md |
| 20時を過ぎたら数を減らす | 台帳・手引き | 聞く | 「モンサクを優先」は β4 の取り下げで外した。数を減らす方は答えが出るまで残す | 人 | docs/rules/DECISIONS_NOW.md |
| 残り作業のページ | 台帳 | 聞く | 今も見ているか分からない。答えが出るまで残す | 人 | docs/rules/DECISIONS_NOW.md |
| 「β公開待ち」の置き場 | 台帳 | やめる | β4 を取り下げた(r1221-001) | — | — |
| 見回りは1本・動きが無ければ止める | 台帳・PATROL | 残す | 社長の決め | 人 | docs/rules/DECISIONS_NOW.md |
| 手を動かす作業は原則チャッピーへ | 台帳 r1217-012 | 聞く | 12/18・12/21・12/22 の決めで変わったように見える。1枚には「見た目はぽっけへ」だけを載せた | 人 | docs/rules/DECISIONS_NOW.md |
| 外の AI の分担と確かめ | 台帳(7行) | まとめる | 7行を6行に。呼び名と受け持ちは今の物だけ | 人 | docs/rules/DECISIONS_NOW.md |
| 配り直しは固定の版で・配ったあと 400 を確かめる | EDGE_REDEPLOY | 残す | jsdelivr で落ちた | rules-index-check | docs/rules/EDGE_REDEPLOY.md |
