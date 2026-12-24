# ビートクエスト 物語の敵120体の仕分け(案・2026-12-22)

社長の頼み「ハムとかアークを使ってるボスはそれを少し変えればいい」「完全に違うやつは生成してつくるか既存モンスターに寄せた名前に」への仕分け表。
**仕分けは社長が「この仕分けで進める」に決めた(12/22・窓口経由)。見本10体は「広げる・2体は直す」(12/22・窓口経由)。全部の敵も「これで入れる」。枝に組み込み済み・main にはまだ入っていない。**

| 分け | 数 | 中身 |
| --- | --- | --- |
| 済 | 25 | 専用の絵がもうある(大ヤドカリ・カニ・大蛇・楽団など) |
| A | 65 | 名前と元のモンスターが合う。色・大きさ・小物で変える |
| B | 27 | 絵を別のモンスターに替える 19 / 名前を寄せる 6 / 台本の言葉だけ 2 |
| C | 3 | 新しく描く(大ムカデ・歯車の2枚。歯車は第71・72話で色ちがい) |

変わる台本は8行(まとめの画像に前と後)。

- 画像: [まとめ](00-matome.jpg)・[B 絵 1](01-B-e1.jpg)・[B 絵 2](02-B-e2.jpg)・[B 名前と C](03-B-name-C.jpg)・章ごと `ch01.jpg`〜`ch12.jpg`
- 仕分けの元: `data.js`。直したら `node docs/progress/beat-quest-foe-look-2026-12-22/make-sheets.js` で画像を作り直す
- 絵の替え方は今ある `look`(見た目だけ)。種族 `sp` は変えないので、曲・譜面・強さ・記録のキーは同じ
- 第56話の砂カニは第21話と同じ絵(肩かけかばんつき)。色か大きさで分ける

## 全部の敵(`foes/`)

- 画像: [直した大ムカデと歯車](foes/fix2.jpg)・章ごとの前→後 `foes/ch01.jpg`〜`ch12.jpg`(見本のときの画像は `foes/mihon/`)
- 絵は93体ぶん(`foes/art/<話>.webp`・1000四方・まん中下寄せ・下の余白4%・足もとの影なし)。第119話メロディー(コラボの子)と第120話ムー(絵は社長が決めた物)は変えない
- 染めと小物: `specs.js`・`specs-rest.js`・部品は `props.js` → `node foes/bake.js [話…]`。大ムカデと歯車: `solid/`(面ごとに光を当てる小さな立体描画)→ `node solid/make.js`
- 技名: 79体・1,341個。`names-all.js` の言葉と本物の技名から `node foes/gen-names.js` が `techs.json` を作る(9字まで・敵をまたいで重ならない・本物そのままの名前は重なってよい)。型・強さ・譜面・id は同じ。前の名前は `before.json`
- 技の動きの担当へ渡す一覧: `techs-motion.tsv`
- 組み込み(12/22): 絵は `images/monsters/bq-story/`(顔は `face/`)・一覧は `data/images/images-enemy.js` の BEAT_QUEST_STORY_ART / FACE・`look: 'BqStory<話>'`。種族・曲・譜面・強さ・id は同じ。第40話だけ技を look で引いているので BEAT_QUEST_LOOK_TECH_OF で前の表につなぐ
- 本物の画面で測る: `node foes/shoot.js --out <dir> [--eps 1,12] [--old-save]`(絵のはみ出し・技名と名前の切れ・古い保存の続き)
- 長い敵の名前は2行にして切らない([前と後](boss-names/long-name-before-after.jpg)・39-beat-quest-battle.jsx)

## 章のボスの名前(`boss-names/`・社長 12/22「このカタカナにする」)

- [決まった名前](boss-names/names.jpg)(案1)。敵の表・話し手の名前・台本106行に入れた(行の id は同じ)
- 台本の前→後: [1](boss-names/script-1.jpg)・[2](boss-names/script-2.jpg)・[3](boss-names/script-3.jpg)(`lines.json`)。名前が分かる場面を敵ごとに1つ決め、それより前は姿や場所で呼ぶ(`names.js` の ★)
- 残り: `claude/beat-quest-polish-20261222` が main へ入ったあとに重ねて測り直す・お話の立ち絵4人の見え方・章ごとの写真

## 12/24 今の main に合わせた分

- 札の前後: `next-card-before-after-1224.jpg`(390幅。左が前・右が後)・`next-card-before-after-1224-320.jpg`(320幅)
- 第1章の10体(札を直す前): `ch01-battle-1224.jpg`
