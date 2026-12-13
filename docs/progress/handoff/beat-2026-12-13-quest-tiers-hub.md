# 引き継ぎメモ: ビート部 ビートクエストの5段・入口・遊び方の案内(2026-12-13 夜・テンポくん session_0113GBaBbD7R16baiTbu4eKc)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat`(r1213-001 の追記14・32〜35)→ このメモ、の順に読んで始める。前の会話の中身は読みに行かない。
公開の印 `BEAT_QUEST_RELEASE` は切ったまま。更新履歴・ヘルプは書かない(体験版の公開のときに窓口がまとめて書く)。
**画面の変更は「止め絵(縦390・横844・縦320)→ 窓口経由で社長の OK → マージ」の順**(#9889 を先に入れてしまったので、窓口から念押しされた)。

## 枝と PR の状態

| 物 | 枝 / PR | 状態 |
| --- | --- | --- |
| 属性のマーク(入口とクエストの画面の札) | #9889 | **マージ済み**。止め絵は枝 `claude/quest-elmark-stills` の `docs/progress/beat-quest-elmark-2026-12-13/`(PR なし・窓口が取りに行く) |
| 台帳 r1213-001 追記32・33 | #9894 | マージ済み |
| 横のクエストの画面の「報酬」の行の欠け+入口の札の直し+入口の作り変え(3つを並べる)+台帳 追記34・35 | **#9893**(`claude/beat-quest-reward-row-1213`) | **未マージ・作り直しが要る**(下の「入口」) |
| 難易度5段+ランキング案A | `claude/beat-quest-five-tiers-1213`(PR なし) | 社長 OK 済み。#9893 が入ったら取り込み直して PR → **マージ前にミハリの確認**(`ship --gate-ok` の流れ) |
| 第1話からの遊び方の案内 | `claude/beat-quest-tutorial-1213`(PR なし) | 作りかけ(下の「案内」) |

## 入口(いちばん先にやる・#9893 を作り直す)

社長の決めごと(12/13 11時半ごろまでの3段階。**最後の形が正**):

1. ~~ビートダンジョンの画面を3つの入口(ビートクエスト・ダンジョン・無限回廊)を同じ重みで並べる~~ → **取りやめ**
2. **ダンジョン・無限回廊とビートクエストを1つにまとめ、名前も画面も「ビートクエスト」にする。中に 物語・今週のボス・ダンジョン・無限回廊・マスモン・装備。装備は共通、ランキングは遊びごとに別**
3. **無限回廊はビートクエストのバトルで終わりなく潜る(深さを競う)。ダンジョンは名前を「ビートアタック」に変え、1曲丸ごと演奏しながら3体が攻撃して総ダメージを競う。どちらもマスモンの3体・経験値・落とし物あり**
   - 中身(ビートアタック・無限回廊の遊び・装備の合わせ方)は設計の会話(session_0113GBaAudM4tZWKBmCUFxUw)が案を作る。入口の画面は「ビートクエストの中に 物語・今週のボス・ビートアタック・無限回廊・マスモン・装備」を前提にする

#9893 の今の中身:
- 横のクエストの画面の「報酬」の行の欠けの直し(横だけ3体の札を「顔の横に名前と Lv」に)… **生かす**
- 入口の札の直し(属性のマーク 20px・クエストの画面の札は 18px・札の絵のジャックとパンドラを外す)… マークの大きさは生かす
- 入口(`RhythmBeatHubScreen`)を3つの入口を並べる形に書き直した物(`BEAT_HUB_ENTRIES`・`.mhbh-three`・`.mhbh-door`)… **取りやめの形。2・3の形で作り直す**(窓口の取りやめの知らせが届く前に作ってプッシュしてしまった)
- 縦320の題「ビートダンジョン」の切れ(戻るの字を「戻る」に)… 名前がビートクエストになるので作り直しの中で合わせる
- 台帳 追記34 は「3つを並べる」の文のまま入っている。**2・3の決めごとで書き直すか、窓口に聞く**(窓口は「台帳の残り1行(入口を3つのコンテンツで並べる)」と言っていたが、その後に決めごとが変わった)

調べ済み:
- ダンジョン・無限回廊は、今はビートクエストのマスモンの編成を使っていない(つながっているのは無限回廊の覚醒の素材「番人の石」の受け取りだけ・`beatQuestEndlessKeeper`)
- 入口の「装備 準備中」はビートクエストの装備の入口。ダンジョンの装備はダンジョンの画面の中に別にある(`80-screen-rhythm-dungeon.jsx` の装備の画面・段3・デバッグの印)→「装備は共通」は設計の会話の案を待つ

## 難易度5段(社長 OK 済み・枝 `claude/beat-quest-five-tiers-1213`)

- 数字(`39-beat-quest-turn.jsx` の `BEAT_QUEST_TIER_POWER`): 敵の体力 ×0.7/1/1.35/1.7/2.1・攻撃 ×0.8/1/1.25/1.5/1.8・経験値 ×0.8/1/1.25/1.5/1.8・落とし物のレア以上 ×0.8/1/1.3/1.7/2.2(伝説 ×1/1/1/1.5/2)
- 譜面(`BEAT_QUEST_TIER_SHAPE` 段4・5、`chord16`・`six` の形、`T === 3` だった所を `T >= 3` に): 譜面 Lv 攻め 36/44/53/65/71・防ぎ 37/47/57/68/78(社長「この差でよい」)。検査 `tools/mode/beat-quest-turn-check.js` を5段に広げた(Lv の測り方の `DIFF` も5段に)
- ランキング案A(`80-screen-rhythm-quest.jsx` の `BEAT_QUEST_RANK_MUL = [0, 0.6, 1, 1.3, 1.6, 2]`・`beatQuestRankScore`): どの段も1つの表・点はダメージ × 段の倍率・保存キー `mh_beat_quest_rank_v1` の形は変えない。検査 `tools/mode/beat-quest-check.js` を合わせた
  - **「ランキングは遊びごとに別」(上の2)とぶつからない**(今週のボスの表の中の話)。ただしビートアタック・無限回廊の表ができたら、そちらの点の作り方は別に決める
- 画面: 5つのボタンを1列(縦320で収まる)・名前と目盛り5つだけ・言葉は表の「強さ」の行。HELL は字を赤く
- Supabase の上限 2,000,000 は届かない(計算): 会心の技 威力61×2・効き目最大・装備の上限 2.4・味方の番12回で、Lv70 で HELL×2 = 358,387 / Lv100 469,066 / Lv300 1,228,003 / 200万を超えるのは Lv504 から(Lv500 までの経験値は約 1,684万)
- 残り: #9893 のあと最新 main を取り込み直す(80-screen-rhythm-quest.jsx の段の表・横のクエストの画面がぶつかる見込み)→ 止め絵を撮り直す(`node tools/mode/beat-quest-polish-shots.js --out <フォルダ> --sizes 320x568,390x844,844x390`・MASTER/HELL の撮影は入れてある)→ PR → ミハリ → マージ
- 修行の場・物語のボスで段を選べるか、はまだ決めていない(今はクエストの画面で選んだ段がそのまま渡る)

## 遊び方の案内(作りかけ・枝 `claude/beat-quest-tutorial-1213`)

- 場面の表: 枝 `claude/beat-quest-tutorial-plan-1213` の `docs/progress/beat-quest-tutorial-2026-12-13/README.md`(14場面)。目印は戦いの画面の担当(session_0113GBaDHeySMXGAppoo6heU)と合わせ済み:
  - 技の一覧 `data-beat-quest-techs`・フィニッシュ `data-beat-quest-scene`・防ぐ `data-beat-quest-guard`・ためる `data-beat-quest-rest-pick`(`data-beat-quest-act` は使わない)・行動の順 `data-beat-quest-order` / 横は `data-beat-quest-order-wide`・属性 `data-beat-quest-el` と `.bqv-chip.good/.down/.weak`・ノーツの層 `[data-rhythm-play-area]`
  - 最初のノーツ: `BEAT_QUEST_TURN_LIVE.q.firstAt`・`.playing`・`.n`(作り直しの枝 `claude/beat-quest-battle-fullsize` にある。main にはまだ無いので、`ep1-notes` は作り直しが入るまで出ない)
- 作った物(80-screen-rhythm-quest.jsx): `BeatQuestCoach`(吹き出し+光る枠・200ms ごとに目印を探す・指した物を押したら終わり)・`BEAT_QUEST_TUTORIAL_STEPS`(14行)・新しいキー `mh_beat_quest_tutorial_v1`・`BeatQuestScreen` を外側の器にして `BeatQuestScreenMain` を中に(戦いの画面のファイルには触っていない)
- 教える戦い(39-beat-quest-turn.jsx の `beatQuestLessonOf`): 物語の第1話は味方の体力が1より下がらない・第2話の最初の手下戦は敵の攻撃 ×0.5
- 撮る道具5本と `tools/boot/quiet-boot-seed.js` で、案内を全部見たことにする行を足した(止め絵に吹き出しを重ねない)
- 残り: 案内そのものの止め絵を撮る道具(`beat-quest-tutorial-shots.js` の名前だけ決めてある)・止め絵(縦390・横844)→ 窓口 → 社長 OK → PR。入口が「ビートクエストの中に全部」になるので、場面の表の 8・9・14(地図・技セット・今週のボス)の指す物は作り直し後の目印に合わせる
- ビルドと必須4検査は通った。`run-checks --changed` はまだ

## ほかの担当

- 戦いの画面: session_0113GBaDHeySMXGAppoo6heU(枝 `claude/beat-quest-battle-fullsize`・社長の OK 待ち)
- 選べる子と属性: session_0113GBaEeLDMwryCbMBmSmR3
- 専用武器とレベル・ビートアタック・無限回廊・装備の共通化の設計: session_0113GBaAudM4tZWKBmCUFxUw
- 送る前に必ず `node tools/merge-main.js`。生成物(index.html・game/*.js・version.json 等)のぶつかりは main 側を取ってビルドし直す
