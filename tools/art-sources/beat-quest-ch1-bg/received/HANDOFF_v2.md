---
■クロードへの引き継ぎ
ビートクエスト第1章の背景ができました。できた番号: 1〜19（1番は既存の承認版をそのまま保存、2〜19を番号順に追加）。
透過 PNG にした番号: 13・14・15・17・19（RGBA、実際の透明度を確認）。
置き場所: art/inbox ブランチの tools/art-sources/beat-quest-ch1-bg/received/
コミットのリンク: https://github.com/aknkakykhk-maker/monhero/commit/450986cc9934af8f6f0a0e71faaf0afffcefb205
2〜19番の差分: https://github.com/aknkakykhk-maker/monhero/compare/2df52f6ee7f8d21a5f1f8d4b6daf33032f70eb1d...450986cc9934af8f6f0a0e71faaf0afffcefb205
絵の大きさと個別コミット:

|番号|PNG|原寸|コミット|
|---|---|---|---|
|1|bq_windmill_hill.png|1254×1254 RGB|[95f6ed3](https://github.com/aknkakykhk-maker/monhero/commit/95f6ed39551c94301f1119c48c7b2ed43d5ccf95)|
|2|bq_village_day.png|1254×1254 RGB|[46f141b](https://github.com/aknkakykhk-maker/monhero/commit/46f141b05e440f2fcb7927b8c1447421dd0762f0)|
|3|bq_village_night.png|1254×1254 RGB|[bb9a2e4](https://github.com/aknkakykhk-maker/monhero/commit/bb9a2e4e33b38053443b5b1b755ec47b9b84ca2f)|
|4|bq_village_festival.png|1254×1254 RGB|[4ad4cfa](https://github.com/aknkakykhk-maker/monhero/commit/4ad4cfaa3bd0c7da20146488a171535e87e52abc)|
|5|bq_wheat_maze.png|1254×1254 RGB|[cba68a6](https://github.com/aknkakykhk-maker/monhero/commit/cba68a67bf020f4926cb498f1415aa1a36837e16)|
|6|bq_whisper_cave.png|1254×1254 RGB|[6e00f05](https://github.com/aknkakykhk-maker/monhero/commit/6e00f05b5454190ee1f438b32b83c40d2fca7576)|
|7|bq_watchtower.png|1254×1254 RGB|[e3b9719](https://github.com/aknkakykhk-maker/monhero/commit/e3b97197e8d9e54fec612b7de1803c0a5a18556d)|
|8|bq_great_rock.png|1254×1254 RGB|[d2f715e](https://github.com/aknkakykhk-maker/monhero/commit/d2f715ecd3866e565769ab2c1a4d2dab2f6f699b)|
|9|bq_castle_cellar.png|1254×1254 RGB|[5be29e9](https://github.com/aknkakykhk-maker/monhero/commit/5be29e927e26f7fad84ecc06dafe5aa5a8c06510)|
|10|bq_field_gate.png|1254×1254 RGB|[132654c](https://github.com/aknkakykhk-maker/monhero/commit/132654cb8911343961c370edcd4d369ed56da6db)|
|11|bq_inn_room.png|1254×1254 RGB|[553c8cd](https://github.com/aknkakykhk-maker/monhero/commit/553c8cdd8bc0100e15c9a393e330cd4adad5adc9)|
|12|bq_combo_sling_sky.png|1254×1254 RGB|[3830edb](https://github.com/aknkakykhk-maker/monhero/commit/3830edb2c7bfe4e531359cc8c47c4a44a454f197)|
|13|bq_combo_sling_ground.png|1254×1254 RGBA|[12ff5c6](https://github.com/aknkakykhk-maker/monhero/commit/12ff5c6ebfb665388d476e770b8bdc18254b7729)|
|14|bq_combo_sling_rock.png|1024×1536 RGBA|[a5eaad8](https://github.com/aknkakykhk-maker/monhero/commit/a5eaad8fda5de5dffb99eea07af7ee14d4da92eb)|
|15|bq_combo_sling_clouds.png|1536×1024 RGBA|[814b68c](https://github.com/aknkakykhk-maker/monhero/commit/814b68c8e5d9a264c11f045eeff4801e8d3cce35)|
|16|bq_combo_rail_night.png|1254×1254 RGB|[f1a6d70](https://github.com/aknkakykhk-maker/monhero/commit/f1a6d70511d7468a7442599ddf2067823605a0fc)|
|17|bq_combo_rail_cloud.png|1536×1024 RGBA|[2a5316d](https://github.com/aknkakykhk-maker/monhero/commit/2a5316d35ee3f956d975d8de52f939af7827632b)|
|18|bq_combo_sky_day.png|1254×1254 RGB|[22ec5ce](https://github.com/aknkakykhk-maker/monhero/commit/22ec5ced7da1cd7cf40425c3ce45b40766bf067b)|
|19|bq_combo_sky_cloud.png|1536×1024 RGBA|[450986c](https://github.com/aknkakykhk-maker/monhero/commit/450986cc9934af8f6f0a0e71faaf0afffcefb205)|

お願い: 1〜11番は monster-hero/images/story-bg/ の同じ名前の背景と入れ替え、12〜19番は合体技の場面の、今コードで描いている背景と入れ替えてください。台帳 r1223-858・868。動きや重ね順、演出は元のまま。art/inbox 枝を丸ごとマージしないこと。原寸・未加工 PNG のみ受け取り、公開は別判断。
気になった所: 正方形は生成の原寸1254×1254（依頼の代替下限）、長方形は指定の1024×1536または1536×1024。1〜19番すべて手本と見比べ、生成原寸・PNGを保ち、GitHubのblob一致確認済み。昼・夜・祭りは同じ昼の採用絵を参照して制作。建物や太鼓の配置は近いが、祭りの遠景風車などはわずかな再描画差があり、完全な画素一致ではない。主役位置は1番軸約39%/44%、2〜4番太鼓台足元約72%、5番帽子約39%/45%、7番見張り台約40〜44%、8番岩の範囲約19〜67%で足元約66%、9番音符を約39〜49%・62〜70%に収めた。13番は3回描き直したが、地平線約26.7%（指定25%より1.7ポイント下）。地面は欠けなし、原寸アルファは大半252〜253で厳密な完全不透明255ではない。15番は左右でアルファが自然に減衰するが最端に少量の残留（例4〜17/255）がある。原寸PNGを加工していないため、取り込み時に必要ならアルファの整形や位置合わせをゲーム側で検討し、特に横縦の合成とタイルの継ぎ目を確認してください。13〜15・17・19は透明度と合成プレビューを確認したが、実ゲームでの重ね・動き・実機は未確認。上記以外の画像は元の時刻・場所を保持。ゲーム本体・main・他枝は一切変更していない。
---
