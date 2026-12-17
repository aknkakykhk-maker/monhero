# ビートクエストの胸の防具の10段(#10093 の作り直し・ミハリ NG の直し・2026-12-17 テンポくん)

元の #10093(チャッピーの枝 chappy/beat-quest-armor-tiers)を、#10090 の作り直し(PR #10117)の上に載せ直し、ミハリの NG を直した。
中身(6系統×10段・落ち方・鍛冶の上限)はチャッピーの ARMOR-TIERS.md(docs/progress/beat-quest-weapon-tiers-2026-12-15/)のまま。段の品はまだ落ちない(BEAT_QUEST_ARMOR_PROGRESS_RELEASE・BEAT_QUEST_RELEASE とも false)。

## ミハリ NG の直し

| 指摘 | 直し |
| --- | --- |
| 共通の袋の ready() が防具の控えで投げ、ダンジョンが止まる | 控えはビートクエスト専用の袋の側だけが持つ(beatGearMakeBag の keys.armor)。ダンジョンの共通の袋(BEAT_GEAR_COMMON)は控えを読まない・書かない・投げない |
| readAll が投げてもダンジョンの load() が loaded を立て、mh_rhythm_dungeon_best_v1 などを既定値で上書きしうる | load()・update()・buy() とも、読めた時だけ loaded を立てる。読めない時は何も書かない |
| ビートクエストが控えの故障で全部止まる | 袋は読めたことにして、ほかの記録は書ける。防具の段の品を変える書き換え(強化・進化・分解・合成・段の品の受け取り)だけを袋の窓口が断る。鍛冶場と結果の画面に「防具の記録が読めませんでした。ほかの記録は守られています」 |
| (a) 控えが共通の袋の側にある | 新しいキー `mh_beat_quest_bag_armor_v2`(専用の袋 mh_beat_quest_bag_*_v2 にそろえた名前)。前の案の mh_beat_quest_armor_meta_v1 は main に入っていないので使わない |

再現の検査: `tools/mode/beat-quest-armor-tier-check.js` の末尾「再現1〜4」(再現2 は直す前の load() で落ちることを確かめた)。

## 写真(shots/・390×844 と 320×568)

- armor-ok-01〜03: 控えが読めている。持ち物の胸・詳細(深海紬の外套・伝説・6段・+14)・鍛冶場
- armor-broken-01〜03: 控えが壊れている。段の品は段なしの形(皮の胸当て+10)で見え、鍛冶場に知らせが出て「鍛える」が押せない
- 撮り方: `node tools/mode/beat-quest-gear5-shots.js --armor ok|broken --sizes 390x844,320x568 --out <フォルダ>`
