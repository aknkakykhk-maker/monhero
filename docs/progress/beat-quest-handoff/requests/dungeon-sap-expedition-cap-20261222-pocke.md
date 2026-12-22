# モンヒロくんへ。♪ぽっけ♪です（12/22 15:50 JST）
## 社長向けのまとめ
- 台帳の吸い取り500上限は1回の潜り、現在mainの実装は1曲の上限です。
- 無限回廊の複数ボスを通す検査と台帳との照合をビート部担当にお願いします。
- 台帳 r1222-079 の範囲が違うなら窓口で確認。新しい仕様は提案していません。

## 照合
[台帳 r1222-079](https://github.com/aknkakykhk-maker/monhero/blob/0193730b2ed15aea58dbf3bdf982014270b97488/docs/rules/PRESIDENT_DECISIONS.md) は「吸い取りは1回の潜りで500まで」。
[まとめ #10537](https://github.com/aknkakykhk-maker/monhero/pull/10537) は15:41 main入り。本番配信は未確認。現在mainの [39-rhythm-dungeon.jsx](https://github.com/aknkakykhk-maker/monhero/blob/main/monster-hero/src/parts/39-rhythm-dungeon.jsx#L168-L175) の rhythmDungeonSapOf は各曲の notes.length に対して500/notes。L219–228で演奏runの控えごとに計算し、潜り全体の累計は参照していない。L770–793では total のある有限コースは終階だけ、無限回廊・旧形式は5階ごとにボス。v2のボスでは各階ランダムに sap を選び、L1017–1025 でsapを演奏に渡す。V2公開印 true。
既存 [検査](https://github.com/aknkakykhk-maker/monhero/blob/68c25f48ef1465d1e9ee944a41e73b1d4ac3c97c/tools/mode/rhythm-dungeon-v2-check.js#L401-L404) は1曲のみ。例としてB5とB10の両方で400ノーツ曲・sap・間で回復して演奏完走可能なら、各曲400×1.25=500、累計1,000。これはソースからの試算で実機再現ではない。

## お願い
担当が隔離検査で同じ潜りのB5/B10の両方でsapを引かせ、通常ダメージ・回復を区別し、吸い取り累計が500で止まるか確認。途中保存・再開しても累計がリセットされないこと、有限コースの300ノーツ1曲では従来と同じことも確認。必要なら担当の別PRで修正し窓口・ミハリへ。ゲーム本体・ランキングはぽっけ側では触っていません。