# ビートクエストのデータ選び
## 保存先の分け方
体験版の本流 `61690a2cc` と照合。共通の頭は `mh_beat_quest_open_`。個別の2・3だけ、頭の直後に `slot2_`・`slot3_` を足す。既存の記録は読み替えも移動もしない。

|区分|キー（共通の頭を省略）|理由|
|---|---|---|
|個別|starter_v2、party_v2、tavern_v2|相棒・仲間・Lv・振り分け・名前・色|
|個別|story_v2、tutorial_v2、guide_v1、train_intro_v1、resume_v1、replays_v1|進行・案内・中断した話|
|個別|wield_v2、wield_sub_v2、wield_v3、story_equip_v1、bag_loadout_v2|装備の並び|
|個別|tx_v2、tavern_tx_v2、played_v1|書きかけの復旧先と最終日|
|共有|weapons_v2、weapons_v3、bag_v2、bag_armor_v2、bag_book_v2、combo_v1|品と素材・段・受け取った印・図鑑|
|共有|farm_v1、weekly_v2、train_daily_v1|かけら・共有経験値・チケット・受け取り回数。能力は1の perks だけ従来どおり。2・3は個別の perks_v1|
|共有|best_v2、tech_rate_v1、ui_v2|自己ベスト・成績と表示設定|
|共有（頭は `mh_beat_quest_` のまま）|rank_v1、play_v1、volume_v1、wield_see_v1|成績と設定の4件は全データで同じ|
|共有|slot_v1|選んだ番号と切り替えの回数。無い時と不正な値は1|
|対象外（頭は `mh_beat_quest_`）|tried_drop_v1、preview_proto、旧 gear_v1、loadout_v1、gear_book_v1、mats_v1、旧版の記録|見る印と以前の記録はそのまま|

## 操作と点検
- 初回はそのまま始める。第1話の途中はモード選び、その後は入口の「データを選ぶ」から替える。消す時は消える物と残る物を出して2回確認する。
- 選ぶ機能だけを止める時は `BEAT_QUEST_SLOTS_ON` を切る。2・3の記録は残り、1から遊べる。装備中の分解防止は続く。
- 公開版の保存先27件と、名前の変わらない設定・成績4件はそのまま。追加39件はデータ1の最終日と回想、2・3用の各18件、選択番号1件。
- 手元の仮の端末で、第1話の途中・話の間・第1章を終えた記録を読み直し、データ1と持ち物、装備、かけら、設定の文字列を照合。元の保存名に書き戻す処理は不要。
- 作り直し10回、2・3の選択と削除、1回だけのごほうび、装備の保護、読み取れない値と容量不足、別の窓、途中で閉じた時の復旧、印を切った時の検査を実施。
- 体験版の引き継ぎを受け取り、3件と選択番号をコード・ファイル・模擬クラウドで確認。クラウドの表と関数は変更しない。

## 引き継ぎ
- [公開後の版で撮った選択と削除の画面（縦・横）](https://github.com/aknkakykhk-maker/monhero/tree/chappy/beat-quest-handoff/docs/progress/beat-quest-handoff/slots-20261230)
- [PR #11292](https://github.com/aknkakykhk-maker/monhero/pull/11292) は検査まで。保存の最終点検と反映は窓口で行う。
