# ビートクエストのデータ選び
## 保存先の分け方
共通の頭は `mh_beat_quest_`。個別の2・3だけ、頭の直後に `slot2_`・`slot3_` を足す。既存の記録は読み替えも移動もしない。

|区分|キー（共通の頭を省略）|理由|
|---|---|---|
|個別|starter_v2、party_v2、tavern_v2|相棒・仲間・Lv・振り分け・名前・色|
|個別|story_v2、tutorial_v2、guide_v1、train_intro_v1、resume_v1、replays_v1|進行・案内・中断した話|
|個別|wield_v2、wield_sub_v2、wield_v3、story_equip_v1、bag_loadout_v2|装備の並び|
|個別|tx_v2、tavern_tx_v2、played_v1|書きかけの復旧先と最終日|
|共有|weapons_v2、weapons_v3、bag_v2、bag_armor_v2、bag_book_v2、combo_v1|品と素材・段・受け取った印・図鑑|
|共有|farm_v1、weekly_v2、train_daily_v1|かけら・共有経験値・チケット・受け取り回数。能力は1の perks だけ従来どおり。2・3は個別の perks_v1|
|共有|best_v2、rank_v1、tech_rate_v1、ui_v2、play_v1、volume_v1、wield_see_v1|自己ベスト・成績と表示設定|
|共有|slot_v1|選んだ番号と切り替えの回数。無い時と不正な値は1|
|対象外|preview_proto、旧 gear_v1、loadout_v1、gear_book_v1、mats_v1、旧版の記録|見る印と以前の記録はそのまま|
