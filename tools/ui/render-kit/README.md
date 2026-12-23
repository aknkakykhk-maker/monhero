# 描き出しの道具(庭・看板・印)

木の看板・金の縁・印・庭を、Blender の Python 部品(bpy)で立体から描き出して、ゲームの絵にする道具。ぽっけの絵・モンスターの絵は使わない(描き直さない)。
最初に使ったのはモンサクのメイン画面の見本(2026-12-22・`56-monsuc-kit.jsx`)。ホームや入口でも同じ物を使えるように、ここに元をまとめる。

## 用意(1回だけ・約1.1GB)
いちばん簡単なのは `bash tools/programs/install.sh blender`(入る場所は `tools/programs/README.md`)。自分で用意する時は、リポジトリの外の空の場所で:
```
python3.11 -m venv v && v/bin/pip install bpy opencv-python-headless pillow
export KIT_OUT=$PWD
```

## 描く → まとめる
```
v/bin/python <ここ>/icons.py -- 150 24                      # 印25個を1枚に(1つ150px・細かさ24)。末尾に rest,cup のように足すと、その印だけ
v/bin/python <ここ>/boards.py -- board 88 72 3 40           # 名前 幅 高さ(画面のpx) 倍率 細かさ
v/bin/python <ここ>/pack.py ui monster-hero/images/success/kit
v/bin/python <ここ>/garden.py -- spring night 1170 1470 40  # 季節 時間 幅 高さ 細かさ(4コアで2〜4分)
v/bin/python <ここ>/pack.py garden spring night monster-hero/images/success/scenes-3d/home-spring-night.webp
```
最後に `node tools/build.js` と `node tools/image-asset-check.js`。

| 名前 | 使う所 | 描く大きさ |
| --- | --- | --- |
| board / boardoff | 副の看板 / 押せない時 | 88 72 3 |
| foot | 下の帯・中断の板(濃い木) | 180 46 3 |
| hero | 主の看板(橙・1画面に1つ) | 200 104 3 |
| frame / talk / gauge | 額縁 / 吹き出し / ゲージの管 | 370 250 3 / 330 46 3 / 214 18 3 |
| desk | 画面の下じき(くるみの板) | 390 420 2 |

別の素材(木のほか)に替える時: `boards.py` で色と質感を変え、**上の表と同じ名前・同じ大きさ・同じふちの太さ**で描く。使う側は、モンサクなら `56-monsuc-kit.jsx` の素材の表 `MSX_KIT_SKIN`(絵の置き場所と字の色)だけを替えれば、全部の画面が替わる。

`hero` のほかの板は `border-image` で伸ばす(角はそのまま・辺だけ伸びる)。切る位置は `56-monsuc-kit.jsx` の CSS と同じ数にする。

## そろえること
- 光は左上の手前から(`sun((.5, -.62, -.75), …)`)。庭も同じ向き(`KEY`)。新しい部品もこの向きで
- 色: 金 `#ffcf5c` / 明るい木 `#f0c98a` / 濃い木の縁 `#96531f` / くるみ `#3b2517` / 橙 `#ff9a2e`→`#e8480f`
- 印の並び順は `icons.py` の `SET` と `56-monsuc-kit.jsx` の `MSX_KIT_ICONS` を同じにする。足す時は後ろへ
- ボタンの段と印の意味は、ホームの決まり(UI-BASE.md)に合わせる

## 庭を増やす時
`garden.py` は 春夏秋冬 × 昼夕夜 を引数で切り替える(草・葉・茂み・花・森の色と、光・窓の明かり)。本描きして目で確かめたのは **春の昼・春の夜だけ**。冬は屋根や地面の雪がまだ無い。
場所を足す時は、地面(`hgt`・`pathmask`)・`leaves`・`bush`・`fence`・`barrel` を使い回して、家の所を別の建物に替える。
