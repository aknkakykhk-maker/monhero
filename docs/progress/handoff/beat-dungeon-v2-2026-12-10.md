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
| 5 | ビートPの店・助手が一緒に叩く・助手の部屋・レーン入れ替え・片手だけ | 枝 `claude/beat-dungeon-v2-stage5`(段4の上)。店の値段は社長の選択待ち(仮に案A) |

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

## いまの状態(2026-12-11 0時台・テンポくん)
- 枝は 段1 → 段2 → 段3 → 段4 の順に積んである(各枝は前の枝を取り込み済み)。**段1 の直し(深さは演奏した階だけ r1211-002・見る印の回は記録に入れない・番号 r1210-102)は段2〜4 にも取り込み済み**
  - 段1: PR #9590(ミハリの再確認待ち。OK が出たらマージしてよい・窓口から合図)
  - 段2: `claude/beat-dungeon-v2-stage2` / 段3: `claude/beat-dungeon-v2-stage3` / 段4: `claude/beat-dungeon-v2-stage4`(どれもまだ PR なし。段1 がマージされたら段2 から順に PR → ミハリ → マージ。保存データに触るのでどれもミハリ待ち)
- 装備ありの週間ランキングの SQL は窓口が本番に流し済み(rhythm_dungeon_weekly_gear・行0・2026-12-11 0時台)
- 印 `RHYTHM_DUNGEON_V2_RELEASE` は偽のまま。更新履歴・ヘルプはまだ書いていない(全部そろえて公開するとき)

## 段5の作り(2026-12-11・テンポくん)
- 計算: `39-rhythm-dungeon.jsx` の「段5」の節(`rhythmDungeonShopCan`・`rhythmDungeonShopBuy`・`rhythmDungeonShopLeave`・`RHYTHM_DUNGEON_SHOP_PRICES`・`rhythmDungeonBuddyLane`・`rhythmDungeonBuddyNotes`・`rhythmDungeonTransformChart`)。扉 `shop`(B3 から・1回の潜りで1回 `shopDone`)・`helper`(次の階だけ `buddyNext`)。店と助手の部屋は同じ分かれ道に並べない
- 店の値段は `RHYTHM_DUNGEON_SHOP_PRICES` の1か所(仮に案A: 回復60/強化100/落とし物150)。窓口へ案A〜C を【報告】判断待ちで送った。決まったら差し替え
- 払い方: `RHYTHM_DUNGEON_STORE.buy(cost, fn)`(80)。ビートPの順番待ち `rhythmEventPointsQueue` に並べて払ってから潜りを保存・保存できなければ戻す
- 助手と一緒に: 強化 `buddy`(ずっと)・助手の部屋(次の1階)。演奏は 30-rhythm-play.jsx で見本の自動の手 `rhythmPreviewHandsStart` に決めたレーンの地上のノーツだけを渡す。点数は 助手が叩いた割合の半分だけ下げる(結果の `dungeonBuddyShare`)
- レーン入れ替え・片手だけ(呪い): 30-rhythm-play.jsx の transformedChart の後で `rhythmDungeonTransformChart`。入れ替えは左右の半分を3レーンずらす(真ん中をまたぐ物はそのまま)・片手は右を左へ折り返し、またぐスライド等は消し、重なる分を間引いて totalNotes を合わせる
- 地図の行: 歌わない部屋の名前は `RHYTHM_DUNGEON_QUIET_ROOMS`(祭壇が Lv.0 と出ていたのも直した)・扉4つの保存の読み直しを 3→4 に
- 検査: v2-check に段5・ブラウザに店・助手・片手だけ(止め絵 v2-16〜20)

## 段5(設計のときのメモ)
設計案の段5: ビートPの店・助手が一緒に叩く・助手の部屋・レーン入れ替え・片手だけ。社長は店と祭壇を入れると決めた(r1210-102)。
- **ビートPの店**(扉の種類 `shop`・曲なし・1回の潜りで1回): ビートPで 回復(ライフ +300)・強化1つ(3枚から)・落とし物1つ(めずらしい以上)を買う。値段は経済の判断が要るので**案を窓口へ出して社長に選んでもらう**(ビートPの持ち物は `addRhythmEventPoints` で足している。減らす関数があるか先に調べる)。歌わない部屋なので played に数えない
- **助手が一緒に叩く**(強化 `buddy`・設計では手間 大): 30-rhythm-preview-hands.jsx の自動の手を演奏の中で決めた1レーンだけに使う形が近い。点数は半分。重さの見張り(nightly-perf)にかかるので小さく作る
- **助手の部屋**(扉 `helper`): 次の階だけ「助手が一緒に叩く」が付く
- **レーン入れ替え**・**片手だけ**(呪い): 譜面の変換。スライド・CHAIN SLIDE の扱いと、押せない重なりの間引き(ノーツ数が変わる → 点数の満点が変わる)に注意。`rhythmTransformChart`(13-bgm-and-rhythm-settings.jsx のミラー)と同じ「元の譜面を書き換えない」形で
- 色なしの呪い(段4で外した)は、作るなら色の組の上書きが要る

## 全部そろったら(公開の前)
1. 段5 まで main に入れる(印は偽のまま)
2. 実際の画面の止め絵(段1〜5)と、1回潜る様子の**音つきの動画**(普通の速さ・字幕で場面の名前・MISS の出ない撮り方・r1210-100)を作る
3. 【報告】判断待ちで窓口へ。社長の OK のあと、印を真にして、更新履歴・ヘルプを書いて(changelog-help-update スキル)公開。印を入れる週はランキングの区切り(新しい週)に合わせる(窓口の指摘)
