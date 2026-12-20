# モンサクでフロリエルを使えるようにする(2026-12-20・社長 r1220-004)

ぽっけの差分(引き継ぎの枝 chappy/beat-quest-handoff の requests/monsuc-floriel-20261220-0257-chappy・e8821781 の source.patch)を
今の main に当て直した(7ファイルとも競合なし)。写真はぽっけが撮った物(基準 809bc13a・縦390/幅320 と横の案内)。

足した所(こちら): 技 ID だけでも専用の動きへつなぐ表 MONSUC_FLORIEL_SLOT_OF(monsuc-arena-check の NG は main でも出ていた)。
検査は光の雨の2枠(n7・u5)だけ msaMotionMs の尺で見る。

待機は変身前・攻撃のときだけ変身後は、次の PR(モンサクの戦い)で入れる。
