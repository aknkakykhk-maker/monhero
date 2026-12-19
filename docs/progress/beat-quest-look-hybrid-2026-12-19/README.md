# ビートクエスト: 相棒の名前と染めの窓(ぽっけの折衷案・社長 OK)の取り込み(2026-12-19)

ぽっけの試作 [703c0435](https://github.com/aknkakykhk-maker/monhero/commit/703c0435f1d8b54c58fe4ca6913ca153599993f6)(枝 chappy/bq-look-name-dye-hybrid・`39-beat-quest-starter.jsx` の `BEAT_QUEST_LOOK_CSS` 1区画だけ)を、最新 main にそのまま当てた。
社長の承認: 12/19 09:18「草原+左の板ボタン+大きい全身」→「この試作で進める」(引き継ぎの枝 requests/bq-look-hybrid-approved-20261219-0918.md)。
名前・染めの仕組み・保存(隊の保存の look)・公開の印は変えていない。

## 写真(左 = 今の main・右 = この版)

装備の画面の「名前」「染める」から開いた窓(`node tools/mode/beat-quest-look-shots.js --tag after --sizes 390x844,320x568,844x390`)。

| | 390×844 | 320×568 | 844×390 |
| --- | --- | --- | --- |
| 名前を付ける | [写真](name-390x844.jpg) | [写真](name-320x568.jpg) | [写真](name-844x390.jpg) |
| 染める | [写真](dye-390x844.jpg) | [写真](dye-320x568.jpg) | [写真](dye-844x390.jpg) |

ぽっけの写真(引き継ぎの枝 requests/bq-look-hybrid-20261219-0915/390.jpg・320.jpg)と同じ見た目(城門の外の草原・紙の箱・左の木の板/右の緑の金縁の板・大きい全身・緑の選んだ枠)を確かめた。
名前と染めを変えたあとも、本編の mh_masu_mons は1字も変わらない(撮る道具が確かめる)。
