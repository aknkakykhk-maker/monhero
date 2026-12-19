# 図鑑の攻撃アクションを B案「舞台と技一覧」にした(2026-12-20 社長の決め・決定の記録 ae0348cc)

- 取り込んだ物: 引き継ぎの枝 `chappy/beat-quest-handoff` の `docs/progress/beat-quest-handoff/requests/dex-motion-view-20261220-0218-chappy/option-b.patch` だけ(A案は入れていない)
- 変えたファイル: `monster-hero/src/parts/57-screen-monster-dex.jsx`(図鑑の攻撃アクションの画面)だけ。
  技の速さ・順番・演出の中身・数字、共通の部品 `BattleAttackMotionPreview`(モンサク・デバッグ)、保存・ランキングは変えていない
- 検査 2 本(`idle-dex-check`・`lineage-dex-check`)は、前の作りの書き方(ボタンの関数名・`bottom:11%`)を文字で決め打ちしていたので、
  同じ意味(フックの順・正方形の立ち絵・通常攻撃と固有技の再生・立ち絵を下寄りにして上に余白)を新しい作りで確かめる形に直した

## 写真(ぽっけの capture.cjs で、同じ技・同じコマに止めて撮影)

左から フロリエル「幽幻なる氷華の大輪」700ms / 剣士モッチー「ガッチャー・クロス」465ms / ウンディーネ 通常攻撃の水弾 248ms / アーク「神光よ汚れを祓え」535ms

- 縦 390×844: `dex-motion-390.webp`
- 横 844×390: `dex-motion-844.webp`(左右の順はフロリエル・剣士 / ウンディーネ・アーク)
- 幅 320×568: `dex-motion-320.webp`

どれもエラーなし・絵の読み込み漏れなし・ページの横のはみ出しなし。フロリエルの全身と花、斬撃、水弾、光は舞台の中に収まっている。
