# 引き継ぎメモ: ビート部 ダンジョンの違う遊び(r1210-102)(2026-12-10)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat` → このメモ、の順に読んで始める。

## 社長の方向(r1210-102・窓口から)
1. 落とし物は**すべて持ち越し**(ダンジョン4段も無限回廊も装備を持ち込める)
2. 無限回廊の週間ランキングは**装備ありと素潜りで分ける**(2つ)。SQL は今の表とデータを壊さない形(新しい表か列)。**SQL 本文は窓口へ送る(流すのは窓口)**
3. **まとめて出す**: 段1〜5 を全部作り、公開の印 `RHYTHM_DUNGEON_V2_RELEASE` を切ったまま積む。途中の PR は印を切ったまま main へ入れてよい(gate どおり・保存データとランキングはミハリ待ち)
4. ビートPの店・祭壇は入れる
- 保存は新しいキー(`mh_rhythm_dungeon_gear_v1`・`mh_rhythm_dungeon_loadout_v1` など)を足すだけ。読み込みは正規化
- 全部そろったら、印を入れる前に【報告】判断待ち: 実際の画面の止め絵 + 1回潜る音つき動画(普通の速さ・字幕・r1210-100)。社長の OK のあと公開
- 段ごとにこのメモを書き足す

## 設計案
枝 `claude/beat-dungeon-hacksla-plan-1210` の `docs/progress/beat-dungeon-hacksla-2026-12-10/README.md`(①〜⑤の候補・落とし物の例・止め絵の見本)

## 段の進み
| 段 | 中身 | 状態 |
|---|---|---|
| 1 | 分かれ道(普通・呪い・休憩所・謎・番人の前室)・呪い5つ・強化4つ(ボス殺し・予知・呪い返し・完璧の加護) | PR #9590(ミハリ待ち・枝 `claude/beat-dungeon-v2-stage1`) |
| 2 | 落とし物(持ち越し前提の形)・宝箱の部屋・祭壇・盾・不屈 | 枝 `claude/beat-dungeon-v2-stage2`(段1の上・段1のマージ後に PR) |
| 3 | 持ち越しの装備(新しいキー2つ)・付け替えの画面・分解と鍛える・ランキング2つ(SQL は窓口へ) | 枝 `claude/beat-dungeon-v2-stage3`(段2の上)。SQL `docs/sql/rhythm-dungeon/RHYTHM_DUNGEON_WEEKLY_GEAR_APPLY.sql` は窓口へ送った |
| 4 | 判定ごとにライフを足す入口(癒やし・なぞり・吸い取り・背水)・ボスの仕掛け・消える/揺れる(色なしは外した) | 枝 `claude/beat-dungeon-v2-stage4`(段3の上) |
| 5 | ビートPの店・助手が一緒に叩く・助手の部屋・レーン入れ替え・片手だけ | まだ |

## 段1の作り(どこを見るか)
- 計算: `39-rhythm-dungeon.jsx` の「違う遊び」の節(`RHYTHM_DUNGEON_V2_RELEASE`・`RHYTHM_DUNGEON_CURSES`・`RHYTHM_DUNGEON_ROOMS`・`rhythmDungeonNeedsDoors`・`rhythmDungeonDoorChoices`・`rhythmDungeonChooseDoor`・`rhythmDungeonSwapBoon`・`rhythmDungeonCurseSettings`・`rhythmDungeonNormalizeV2`)
- 潜りの印 `run.v2` は潜り始めに `rhythmDungeonV2On()` で決まる(途中で変わらない)。印の無い潜りは今と同じ(検査で見張る)
- 画面: `80-screen-rhythm-dungeon.jsx` の「分かれ道」「番人の前室」・地図の「分かれ道へ」・曲の画面の呪いの札。見る印の切り替えは `RhythmDungeonV2PreviewSwitch`(デバッグの「ビートダンジョン」の欄の中)
- 演奏: `30-rhythm-play.jsx` は2か所だけ(呪いの設定の上書き `dungeonCursedSettings`・`rhythmDungeonScaleLife` の noHeal)
- 検査: `tools/mode/rhythm-dungeon-v2-check.js`・`rhythm-dungeon-v2-browser-check.js`(SHOT_DIR・SHOT_W・SHOT_H で止め絵)

## 気をつけること
- 無限回廊の記録・週間ランキングの深さは**演奏した階だけ**(run.played・社長 r1211-002・装備ありの表も同じ)。地図の階の番号は今のまま。ダンジョン4段の記録は地図の階
- 公開の前の見る印の回(run.preview)は記録・称号・週間ランキングに入れない(ミハリの指摘)
- 更新履歴・ヘルプは、全部そろえて公開するときに書く(印を切ったままのあいだは書かない)

## 段2の作り
- 計算: `39-rhythm-dungeon.jsx` の「落とし物」の節(`RHYTHM_DUNGEON_GEAR_BASES`・`RHYTHM_DUNGEON_AFFIXES`・`rhythmDungeonRollItem`・`rhythmDungeonFloorDrop`・`rhythmDungeonEquip`・`rhythmDungeonGearStats`・`rhythmDungeonNormalizeItem`)。効き目は `rhythmDungeonPlayConfig`・`rhythmDungeonFloorScore`・`rhythmDungeonAfterFloor`・`rhythmDungeonDoorChoices` に入れた
- 潜りの装備は run.loot(拾った物)と run.gear(枠 → uid)。段3で持ち帰り(`mh_rhythm_dungeon_gear_v1`)・潜り始めに付けた物を持ち込む(`mh_rhythm_dungeon_loadout_v1`)
- 画面: 「落とし物を拾った」(run.found があるとき・強化を選ぶ前)・地図の装備の列・宝箱と祭壇の扉
- 検査のブラウザでは落とし物は運しだいなので、越えたあと found を空にしてから進め、最後に拾った画面をわざと出して見る

## 段3の作り
- 計算: `39-rhythm-dungeon.jsx` の「持ち帰り・持ち込み・分解・鍛える」の節(`rhythmDungeonNormalizeGear`・`rhythmDungeonCarryIn`・`rhythmDungeonBringHome`・`rhythmDungeonSalvage`・`rhythmDungeonForge`・`rhythmDungeonSetLoadout`)。記録は `rhythmDungeonMergeBest` が装備ありの無限回廊を `endlessGear` へ
- 保存の窓口 `RHYTHM_DUNGEON_STORE` が gear・loadout も読み書きする(patch に gear / loadout)。`rhythmDungeonCloseRun` で持ち帰る
- 画面: `RhythmDungeonGearScreen`(入口の「装備」)・無限回廊の入口の 装備で潜る / 素潜り・ランキングの 素潜り / 装備あり
- 通信: `39-rhythm-dungeon-rank-api.jsx` の3つの関数に geared(装備ありは別の表と関数・無い環境では装備ありだけ止める)
- 本体: 60-app.jsx の setSubmitter(`st.last.geared` を見る)と rhythmDungeonRankApi(geared を渡す)

## 段4の作り
- 計算: `rhythmDungeonPlayGain`・`rhythmDungeonPlayExtras`・`rhythmDungeonBossRoom`・`rhythmDungeonScrollTable`・`RHYTHM_DUNGEON_BOSS_FX`・`RHYTHM_DUNGEON_GUARD_HP`
- 演奏(30-rhythm-play.jsx)はこの段で3か所: 速さの表の代わり(`dungeon.scroll`・譜面に表があれば譜面が勝つ)・回復の入口・仕掛けの絵 `RhythmDungeonPlayFx`(80 の中)
- 色なしの呪いは外した(色の組の上書きが要る。作るなら別の段で)。番人の体力は演奏の中のゲージなし(越えた後に点数で判定)
- 演奏の重さ: 足したのは CSS の動きの3枚だけ(コマごとの計算なし)。毎晩の nightly-perf で見る
