# ビートクエスト第3章: 浜・浜の林・鈴の通りの背景をぽっけの絵に差し替え(2026-12-19)

ぽっけ(♪ぽっけ♪)の原画3枚(社長 OK)で、第3章の仮の絵(第2章の絵)を差し替えた。
頼み: `docs/progress/beat-quest-handoff/requests/bq-ch3-art-beach-grove-20261219-0550.md`・`bq-ch3-art-bell-town-20261219-0556.md`(枝 chappy/beat-quest-handoff)

| 台本の背景名 | 前(仮) | 後 | 出る所 |
| --- | --- | --- | --- |
| `<island_beach・仮>` | bq2_breakwater_dawn | **bq3_beach** | 第1話・第9話 |
| `<island_grove・仮>` | bq2_fog_bridge | **bq3_grove** | 第2話 |
| `<bell_town・仮>` | bq2_harbor_clear | **bq3_bell_town** | 第3話 |

- 原本: `tools/art-sources/beat-quest-ch3/received/bq3_bg_{beach,grove,bell_town}.png`(1254×1254・ぽっけのコミット 07f03607・fb47697e のまま)
- ゲーム用: `monster-hero/images/story-bg/bq3_bg_*.jpg`。画質を下げない決まり(⑥-2)どおり原寸 1254×1254 のまま、形式だけほかの背景と同じ JPEG(quality 90・mozjpeg)。281KB・409KB・423KB。開いた時に読む側(起動時の一覧には入らない)
- 登録: `data/breeder.js` の `STORY_SCENE_IMAGES`(bq3_beach・bq3_grove・bq3_bell_town)、`data/assistants.js` の `BEAT_QUEST_STORY_BG` の当て先。`BEAT_QUEST_STORY_BG_STANDIN` から3つを外した(残りの仮は6つ)
- 第3章は公開の印の内側。保存・ランキング・台本の文は触っていない

## 写真(左 = 今・右 = 直し)

| 場面 | 390×844 | 320×568 | 844×390 |
| --- | --- | --- | --- |
| 第1話 浜 | [写真](ep1-beach-390x844.jpg) | [写真](ep1-beach-320x568.jpg) | [写真](ep1-beach-844x390.jpg) |
| 第2話 浜の林 | [写真](ep2-grove-390x844.jpg) | [写真](ep2-grove-320x568.jpg) | [写真](ep2-grove-844x390.jpg) |
| 第3話 鈴の通り | [写真](ep3-bell-town-390x844.jpg) | [写真](ep3-bell-town-320x568.jpg) | [写真](ep3-bell-town-844x390.jpg) |

撮り方: `node tools/mode/beat-quest-ch3-bg-shots.js --out <フォルダ> [--before]`(--before は配る台本の当て先だけを前の仮の絵に戻して撮る)

- 横(844×390)は、お話の文の欄が画面の真ん中に重なる作り(前の仮の絵でも同じ)なので、絵の真ん中(鈴の通りの布団・屋根の小箱、浜の宝箱)は欄の裏になり、両端だけが見える。縦はどの絵も題の帯の上下に見どころが出る

## 追加: 島の宿・薬草畑(2026-12-19 10時台)

ぽっけの原画(`bq3_bg_island_inn.png` コミット ac6511da・`bq3_bg_herb_hill.png` コミット f9878932)を、上と同じやり方で差し替えた(原寸 1254×1254 のまま JPEG・266KB・445KB)。

| 台本の背景名 | 前(仮) | 後 | 出る所 |
| --- | --- | --- | --- |
| `<island_inn・仮>` | bq2_harbor_inn | **bq3_island_inn** | 第3・6・9話 |
| `<herb_hill・仮>` | bq2_fog_bridge | **bq3_herb_hill** | 第5話 |

| 場面 | 390×844 | 320×568 | 844×390 |
| --- | --- | --- | --- |
| 第5話 薬草畑 | [写真](ep5-herb-hill-390x844.jpg) | [写真](ep5-herb-hill-320x568.jpg) | [写真](ep5-herb-hill-844x390.jpg) |
| 第6話 島の宿 | [写真](ep6-island-inn-390x844.jpg) | [写真](ep6-island-inn-320x568.jpg) | [写真](ep6-island-inn-844x390.jpg) |

残りの仮の背景は4つ(chest_cape・chest_cape_color・island_quay・chest_storehouse)。
同じ便の敵2体(砂かきの大ガニ・屋根の巣作り鳥)は、種族を替えると山場の曲(beatQuestMinionSongOf)と丈夫さが変わるため、まだ入れていない(窓口の判断待ち)。

## 追加: 岬2枚・荷揚げ場・倉庫・島の絵地図(2026-12-19 11時台)

ぽっけの原画(コミット ae42af3c・ee1b16a1・00f588bf・fc1c826f)を、上と同じやり方で差し替えた。これで第3章の仮の背景・地図は無い(`BEAT_QUEST_STORY_BG_STANDIN`・`BEAT_QUEST_MAP_STANDIN` とも空)。

| 台本の背景名 | 前(仮) | 後 | 出る所 |
| --- | --- | --- | --- |
| `<chest_cape・仮>` | bq2_lighthouse_day | **bq3_chest_cape** | 第4話・第10話(色が戻る前) |
| `<chest_cape_color・仮>` | bq2_harbor_clear | **bq3_chest_cape_color** | 第10話の色が戻る1行だけ(海の飛び石) |
| `<island_quay・仮>` | bq2_pier | **bq3_island_quay** | 第6・8話 |
| `<chest_storehouse・仮>` | bq2_library | **bq3_storehouse** | 第7・8話 |

| 場面 | 390×844 | 320×568 | 844×390 |
| --- | --- | --- | --- |
| 第4話 岬 | [写真](ep4-cape-390x844.jpg) | [写真](ep4-cape-320x568.jpg) | [写真](ep4-cape-844x390.jpg) |
| 第6話 荷揚げ場 | [写真](ep6-quay-390x844.jpg) | [写真](ep6-quay-320x568.jpg) | [写真](ep6-quay-844x390.jpg) |
| 第7話 倉庫 | [写真](ep7-storehouse-390x844.jpg) | [写真](ep7-storehouse-320x568.jpg) | [写真](ep7-storehouse-844x390.jpg) |
| 第10話 色の戻った岬 | [写真](ep10-cape-color-390x844.jpg) | [写真](ep10-cape-color-320x568.jpg) | [写真](ep10-cape-color-844x390.jpg) |

### 島の絵地図(`bq3_map_island`・小さい版 720px は `images/small-art/`)

第3章の地図の点(`BEAT_QUEST_MAP_CH3`)を、島の輪 浜→林→通り→畑→倉庫→岬 の順に、話の場面の場所へ置き直した(第1話 浜・第2話 林・第3話 鈴の通り・第4話 通りと畑の間の橋・第5話 薬草畑・第6話 荷揚げ場・第7話 倉庫・第8話 倉庫の下の道・第9話 浜沿いの道・第10話 岬)。
島は絵の真ん中にあるので、縦の画面の x は 390 幅と 320 幅の島の広がりの間に置いた(320 幅では右の 6〜8 が少し詰まる)。
写真(今の版だけ): [390×844](map-390x844.jpg)・[320×568](map-320x568.jpg)・[844×390](map-844x390.jpg)

敵4体(大ガニ・巣作り鳥・大ヤドカリ・荷札の大蛇)は、種族(曲・強さ)を変えずに絵だけを替える別の PR で入れる。
