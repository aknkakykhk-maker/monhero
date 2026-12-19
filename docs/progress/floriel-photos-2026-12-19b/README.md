# フロリエルを設定資料どおりに作り直した写真(2026-12-19・PR #10241)

公開の印 `FLORIEL_OPEN` は false のまま。写真は撮るときだけ手元で印を真にして撮った(図鑑・編成)。
保存キー・ランキングは変えていない。

| 写真 | 中身 |
| --- | --- |
| `1-face-icons.jpg` | 顔アイコンの案。変身後(花束の絵)3案・変身前(小動物の絵)3案。(仮)は今ゲームに入れた案2 |
| `2-disc-icons.jpg` | 円盤石アイコンの案。変身後・変身前 各3案(大きさ違い)。(仮)は B |
| `4a-dye-regions.jpg` | 染色の部位分けの図(変身後・変身前 各5部位) |
| `4b-dye-samples.jpg` | 5色で染めた見本4配色(A 桜 / B 月夜 / C 若葉 / D 夕やけ)× 変身後・変身前。ゲームと同じ処理で染めた |
| `5-dex.jpg` / `6-party.jpg` | 図鑑と編成(縦 390×844)。一覧の札は変身前の絵が出ている |

## 決めごとと写真の突き合わせ

| 決めごと(社長 12/19 9時台・窓口経由) | 満たした所 | 写真 |
| --- | --- | --- |
| 1. 変身前 = 小動物の姿(花の輪付き)`xmas-special-2026/flowers.webp`。floriel-base.png を作り直す | `images/monsters/floriel-base.png` を flowers.webp から作り直した(1024 四方へ縮めただけ) | 4a 下段・5・6 |
| 2. 変身後 = 花束を持つ絵 `bouquet.webp`。floriel.png・バトル用・一覧用も | `images/monsters/floriel.png` を bouquet.webp から作り直した(正方形の透明な台に置いて 1024 四方へ縮めただけ)。バトル用 `monster-battle/`・一覧用 `monster-thumbs/` は build.js が作り直した | 4a 上段 |
| 3. 剣の絵 armed.webp は技の演出用(技はぽっけ) | 立ち絵からは剣の絵を外した。技の名前・技の動き・効果音には触っていない | — |
| 4. アイコン類は変身前・変身後の両方を2〜3案 | 顔アイコン 各3案・円盤石アイコン 各3案。変身前の2つはマーケットに「フロリエル(変身前)の〜」として仮に足した(印の内側) | 1・2 |
| 5. 染色は両方を5部位。元の色のまま残る所を作らない(肌と目は除く)。境目は仕上げの道具で詰める | 絵ごとの配信マスク2枚(`floriel-dye-mask.PNG`・`floriel-base-dye-mask.PNG`)。境目は `tools/image/refine-dye-mask.js` の仕上げで絵の線へ寄せ、残った点はとなりの部位で埋めた(目と肌以外の塗り残し 変身後17画素・変身前0画素) | 4a・4b |
| 6. 待機アニメも新しい絵で | 待機アニメは全体をふわりと浮かせる形(部分の切り抜き無し)なので、新しい絵のまま動く | — |
| 7. フロリエル本人の絵を新しく生成・加工して置き換えない | 縮めと形式の変換だけ(開発用のコピー)。顔アイコン・円盤石は今までの道具で切り取り・土台に重ねただけ | — |
| 8. FLORIEL_OPEN は false のまま。保存キー・ランキングは変えない | 変えていない | — |

## どの画面でどちらの絵が出るか(判断待ち)

アーク・イブリースは絵が1枚なので、出し分けの決まりが無い。今はこうなっている:

- 変身後(花束)… 図鑑の詳しい画面・バトルの盤面・顔の切り取り(染めた顔)・顔アイコン(プロフィールなど)・円盤石(解放用)
- 変身前(小動物)… 図鑑の一覧の札・編成の札と枠・マスモンの小さい絵など `iconUrl` を使う所

## 予告用の絵(更新履歴で使うまで置いておく。images/events/ に置くと「使っていない画像」の検査で止まるため)

| 絵 | 道具 | 前例 |
| --- | --- | --- |
| `for-changelog/floriel-notice.jpg`(見出しの絵・880四方) | `tools/image/make-floriel-lineage-notice.js` | `images/events/kyubi-orihime-notice.jpg` |
| `for-changelog/floriel-dye-preview.jpg`(染色イメージ・部位番号つき・配色は仮で A 桜) | `tools/image/make-floriel-dye-preview.js` | `images/events/kyubi-dye-preview.jpg` |
| `for-changelog/floriel-profile.jpg`(紹介カード) | `tools/image/make-floriel-release-notice.js` | `images/events/illumine-profile.jpg` |

使うときは `images/events/` へ移して、更新履歴から参照する(移すのは更新履歴を書く会話)。
