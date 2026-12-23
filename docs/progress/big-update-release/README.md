# 大型アップデート: 同時に入れる印と物の表

公開は社長の合図で、下を**全部いっしょに**入れる(範囲: 台帳 r1222-058)。1つでも残すと、前の見た目と新しい見た目が混ざる。
入れ忘れは `node tools/boot/big-update-release-check.js` が落とす(全部切の間は通る)。

## 印を真にする物

| 物 | 印 | 置き場所 | 今(2026-12-23) |
| --- | --- | --- | --- |
| 新しいホームと、全部の画面の新しい見た目 | `HOME_REFRESH_PUBLIC_RELEASE` | `17-release-changelog-login-missions.jsx` | main(#10583)。お知らせの新しい画面(`51-news-board.jsx`)も同じ印 |
| モンサクの新しい見た目・β4・新しい助手3人(ソラシド・きゅうこ・えるびん) | `RELEASE_FLAGS.monsucBeta4` | `17-release-changelog-login-missions.jsx` | 枝だけ(`claude/success-battle-20261222` ほか)。**ホームの印だけだと、モンサクの中が紫のまま**。印を入れる PR で `node tools/success/monsuc-aid-guide-shoot.js` を1回打ち、ヘルプの「助手ごとの特別な力」の絵を撮り直す(画面が木になり、今の絵は古く見える) |
| モンヒロバトルの技の演出(味方と敵) | `BATTLE_FX_BOOST_PUBLIC_RELEASE` | `17-release-changelog-login-missions.jsx` | 入れ物と印は main(切)。技ごとの分は #10518 ほか |
| 染色の新しい部位と濃さ | `DYE_V2_OPEN` | `data/ally-monsters.js` | 枝だけ(#10523) |
| ビート: 難易度 SINGULARITY | `RHYTHM_SINGULARITY_RELEASE` | `tools/mode/song-files/common.txt` | 枝だけ(#10601)。ヘルプの added・おしゃべりの説明(`claude/singularity-release-day-1224`)・公開の後に assistant-chat を配り直し(窓口) |
| ビート: 見やすい視点と、上がる・下がるスライド | `RHYTHM_CLEAR_VIEW_RELEASE` | `tools/mode/song-files/common.txt` | 枝だけ(`claude/beat-slide-rise-1223`) |
| ビート: 演奏中の表示「刃」 | `RHYTHM_HUD_LOOK_RELEASE` | `30-rhythm-hud-look.jsx` | 枝だけ(#10587) |
| ビート: 演奏の光 / サビと曲の終わりの光 | `RHYTHM_LIGHT_RELEASE` / `RHYTHM_SCENE_LIGHT_RELEASE` | `17-release-changelog-login-missions.jsx` | 枝だけ(#10587) |

ビートを一緒に出すのは、社長の 12/23 の「全部まとめる」(窓口)。r1222-058 の「別に出す」は古い。演奏の初めの設定(r1223-043)も同じ日。

## 印が無く、同じ時に main へ入れる物

| 物 | 枝 / PR | 注意 |
| --- | --- | --- |
| ボタンの音 | `claude/ui-se-release`(オンガクくん) | 更新履歴とヘルプも入っている。先に入れると音だけ公開される |
| 助手ライフのマスモンの立ち絵の置き方 | `claude/refresh-life-art-axis-1223`(ヘヤくん2) | **公開の印を入れる前に、必ず main へ**(窓口)。検査は見ていない |
| モンヒロバトルの効果を説明どおりに働くようにする直し | #10553 `claude/sumizumi-battle-moves`(スミズミくん) | PR の題に「大型アップデートまで保留」とある。検査は見ていない |
| フロリエルの勇者特性「花開く意志」の支援(味方全員の回復と会心) | `claude/floriel-trait-20261223`(ハナサキ) | 12/23 に公開の枝へ取り込み済み。タクティクス #10630 が入ったら `node tools/battle/floriel-support-check.js` をもう1度回し、ハナサキに画面を見てもらう |

## 確かめた物(自分の印は無い)

- タクティクスの戦いの画面(`claude/tactics-clear-20261222`): ホームの印の中(`homeRefreshOn()`)。先に main へ入っていれば、ホームの印で一緒に出る
- #10491(染めた時の色付きの直し): 閉じた PR。中身が染色の枝(#10523)に入っているかは、まだ確かめていない

## モンサクの新しい試合の技(入れると決まった・r1223-121)

| 物 | 印 | 決まり |
| --- | --- | --- |
| モンサクの新しい試合の技 | `RELEASE_FLAGS.monsucBoutNew` | **印の PR で、上の9つと一緒に真にする。** 困った時は、この1行だけを `false` に戻せる |

印の検査の「全部いっしょ」には入れない(この印だけを戻せるように、上の表とは別のまま)。

## 一緒に出さない物(印を触らない)

モンヒロビートの立体の舞台、ビートクエスト(`BEAT_QUEST_RELEASE`。新しい戦いの見た目も)、ビートダンジョンの図鑑など、助手の着替え(`ASSISTANT_COSTUME_PUBLIC_RELEASE`)、タクティクスの本公開(`TACTICS_MODE_PUBLIC_RELEASE`)。

## 入れる日の手順

1. 上の物が全部 main に入っているかを見る
2. 1つの PR で、印を全部真にする・ボタンの音を取り込む・更新履歴とヘルプを書く(文の下書きは [`NEWS-DRAFT.md`](NEWS-DRAFT.md))
3. `node tools/boot/big-update-release-check.js` と全部の検査を通す
4. 新しい絵と音が、ダウンロードの一覧へ戻ることを確かめる
5. 重さと起動の時間を、前の本番と比べる(公開を止める条件ではない・r1223-120)
6. ミハリに見せてから、社長の合図でマージする

ホームの側の細かい注意: [`dev-home-refresh-2026-12-22.md`](../handoff/dev-home-refresh-2026-12-22.md) の「公開する時」
