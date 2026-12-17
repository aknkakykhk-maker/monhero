# ビートクエストの防具・飾り14品と第2章の戦い(#10090 の作り直し・2026-12-17 テンポくん)

元の #10090(チャッピーの枝 chappy/beat-quest-equipment-ch2)を、今の main(#10104 の専用の袋 mh_beat_quest_bag_v2 入り)に載せ直した。

- CI の wide-checks が落ちていた原因: 生成物(game-system.jsx・version.json)を作り直していなかった(build.js --check)。中身の検査は通っていた
- 今の main に合わせた所: 装備中の判定(beatQuestWornLoadout)が共通の袋 BEAT_GEAR_COMMON を読んでいた → 専用の袋 BEAT_QUEST_GEAR_BAG へ。検査の武器のキーを _v2 へ
- 形の表(../beat-quest-armor-forms-2026-12-17/README.md・社長 OK)どおり、28品(今の14品 + 新しい14品)に形を持たせた(BEAT_QUEST_ARMOR_FORM_OF・39-beat-gear-common.jsx)。絵はチャッピーの80枚が届いてから使う(まだ画面からは呼ばない)。見張り: beat-quest-equip-flat-check.js
- 320幅の持ち物のタブ: 品が増えて「お守り 12」と2桁になり、字が枠からはみ出した → 320幅では数を2段目に出す(図鑑のタブと同じ形)
- 撮影の道具(beat-quest-gear5-shots.js)の見本を専用の袋へも入れ、14品を持たせた

## 写真(shots/)

390×844 と 320×568。01 装備の5枠 / 02 ピクシー / 03 胸を選ぶ(新しい盾・胸当てが候補に出る) / 04 付けた後 / 05 持ち物(14品) / 10 タイガーの腕 / 11 腕を選ぶ。
320×568 の「画面の外」は下へ送ると見える所(崩れではない)。
