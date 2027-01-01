# 引き継ぎ: キセカエくん3 → キセカエくん4

- 枝 `claude/bq-kisekae-all-0102`。**PR はまだ送っていない**(次の直しを同じ PR に入れるため)。説明・場面の一覧・写真は [README.md](README.md)
- 社長の決め: r1226-848「公開する」(いまの形のまま。EX・合体技は武器なし)

## 次の仕事(まだ何も始めていない)

社長 r1226-849「ライガーが相変わらずセンターずれしてる 尻尾も見切れちゃってる」。直して、**同じ PR に入れる**。

## ここまで済んだ事

- 仕事1(全部の場面で装備と染色)・仕事2(替える画面の3点)
- 横画面の「1体が上がる」で名前が題の飾りに隠れるのを直した(名前を足もとへ。12文字まで見えるのを 844×390・568×320 で確かめた)
- 更新履歴2件とヘルプ3か所(文は窓口へ送った。返事はまだ)
- 検査: 全部の検査は 478本 OK・NG 0(15分で切った。名前の直しの前)。名前の直しの後は、レベルアップの検査(縦・横)・更新履歴とヘルプ・着せ忘れ・render-error・syntax・未定義参照だけ

## 全身を置く位置と大きさを決めている所

**1. 種族ごとの表**
- `data/images/images-ally.js` の `ART_BODY_AXIS`(1873行あたり) … 絵ごとの、胴のまん中の横の割合
- `80-screen-rhythm-quest.jsx` の `BEAT_QUEST_BODY_ANCHORS`(3242行) … 寄せるのは Tiger・Ghost・Kyubi だけ。値は上の表から
- `15-dye-and-art.jsx` の `monsterArtScaleOf`(1653行) … 焼く時の、種族ごとの大きさとずらし
- 合体技・EX だけの物: `BEAT_QUEST_RIG_BOX`・`BEAT_QUEST_RIGS`(39-beat-quest-combo-stage.jsx。`body()` の中で Tiger だけ横の中心が 252)・`BEAT_QUEST_EX_FACE`(39-beat-quest-ex-show.jsx)

**2. 部品**(80-screen-rhythm-quest.jsx)
- `beatQuestBodyArtOffset`(3244行)と `BeatQuestAnchoredBodyImage`(3252行) … 表の種族だけ、胴がまん中に来るように絵へ `translate` を付ける
- `BeatQuestBakedArt` の `big`(3402行) … 装備を着けた絵は回りに空きがある(`BEAT_QUEST_GRIP_PAD` 0.18。39-beat-quest-wield-grip.jsx)ので、CSS の `scale` で 1.36 倍に広げる。`data-wield`・`--wk` が付く。足もとの中心から広げるのは `foot`(戦いの部品は場面の CSS が決める)

**3. 場面ごとの CSS**

| 場面 | 場所 |
| --- | --- |
| 入口 | 80-screen-rhythm-quest.jsx `.mhbh-mem .art`(3440行あたり)・`[data-tail]`(3021〜3032行。ライガーのしっぽの分だけ横の位置を替えている) |
| 地図の相棒 | 同 `.road-pal`(2921行) |
| ステータス | 39-beat-quest-status.jsx `.bqs-mon .mon`(68行) |
| 装備の画面・覚醒 / 工房 / 替える画面 | 39-beat-quest-gear-ui.jsx `.mhqg-hero .mon`(265行)/ gear-board.jsx `.bqgb-mon` / gear-mirror.jsx `.bqmr .fg` |
| 共有経験値・アビリティ / 結果の隊 | 39-beat-quest-auto-ui.jsx `.bqq .sc .m`(156行)/ `.bqq-res .team`(295行) |
| レベルアップ | 39-beat-quest-lvup.jsx `.bqlu .art`(223行)・`.n1`/`.n2`/`.n3` の `.art`(259〜273行) |
| お話 | story-stand.jsx `[data-bq-stand] .mon`(189行〜)・story-big.jsx(38行)・story-act.jsx(43行) |
| 体験版の終わり / 名前を付ける | trial-bye.jsx `.team .art`(17行)/ starter.jsx `.mhbql .art` |
| ビートアタック / 無限回廊の入口 | attack-ui.jsx `.bqat .mates`(83行)/ mugen-ui.jsx `.bqmg .team`(76行) |

**コードを読んで気づいた事(画面で測っていない)**
- `translate:none!important` を書いた場面では、2 の寄せが効かない: お話の3つ・体験版の終わり・相棒を選ぶ画面。しっぽまで含めた絵のまん中が枠のまん中に来るので、胴が左へ寄って見えるはず
- 寄せが効く場面では、しっぽが右へはみ出す。枠の右が切れる所では、しっぽが切れる。撮った写真では、縦のレベルアップ(1体)のしっぽが画面の右端で切れている。3体の時は、しっぽが右の紙の下へ入る
- 左に持つ武器を切らないために、この枝で左の余白を足した所がある(共有経験値・アビリティ・お話・体験版の終わり・レベルアップの2〜3体)。`:has(img[data-wield])` で探せる。その分、体が右へ寄っている

**撮り方**: `node tools/mode/beat-quest-outfit-shots.js --out <フォルダ> [--size 320x568] [--only hub,lvup-one,story3] [--sp Tiger,Mocchi,Suezo] [--dist <前の配信物>] [--name 名前] [--film]`。前の配信物は、直す前に `monster-hero/` の `game/`・`game-system.compiled.js`・`index.html`・`version.json` を写しておく

## 直した後

1. 前後の写真を窓口へ → 社長の OK。更新履歴へ1件足す(同じ日の直しは、いまの「細かい直し」の項目へ足す)
2. PR の順番は ビークエ第3章 → 歌詞(`claude/rhythm-lyrics-0101`)→ これ。前の2つの先端が決まったと窓口から知らせが来たら、重ねて `node tools/build.js`・検査・更新履歴の時刻を直し、1回だけ送る。点検はミハリ81

## その後(仕事3・アクセを部位ごとに付ける)

- 引き継ぎは枝 `claude/bq-kisekae-0101` の `docs/progress/beat-quest-kisekae-0101/HANDOFF.md`。この PR がマージされた後の main から枝を作る
- 同じ所を触るファイル: `39-beat-quest-wear-kit.jsx`(`beatQuestWearRear` を足した)
- 耳飾り・部位を足したら、合体技の中で体の外へはみ出す所が切れないか見る(`BEAT_QUEST_RIGS_WORN`)

## 気をつける事

- 新しく姿を出す所は `<BeatQuestBody m={隊の1体} />` だけでよい。着けない時は `wear="off"` と、`beat-quest-outfit-check.js` の表にわけを書く
- お正月のおみくじの画面が撮影に重なる。種に `mh_newyear_2027_v1` を入れて済ませておく(`beat-quest-ex-shots.js` は対応済み)
- 検査を全部回している間は、撮影を並べない(メモリが足りなくなった)

---
**2027-01-02 追記(キセカエくん4)**: 「次の仕事」のセンターずれは直した。続きは [beat-quest-center-0102/HANDOFF.md](../beat-quest-center-0102/HANDOFF.md)
