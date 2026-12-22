# 戦術カードの見た目(枠と絵)

2026-12-22 社長「バトルカードの戦術カードも見た目ほしいね」「これはぽっけにたのもうか」。担当: カード部フダエ。枝 `claude/card-tactic-art-20261222`(親は `claude/all-screens-refresh-20261222`)。
公開の印は全画面の一新と同じ(`homeRefreshOn()`・切のまま)。印が切の間は、今の見た目のまま。

- 絵の一覧(246枚の分け方): [`LIST.md`](LIST.md) / ぽっけへの頼み文 第1便(2枚): [`PROMPTS-1.md`](PROMPTS-1.md)
- 枠の見本(絵は仮): [`1-list.webp`](1-list.webp) 一覧 / [`2-pack-sr.webp`](2-pack-sr.webp) パックで SR / [`2b-pack-sr-320.webp`](2b-pack-sr-320.webp) 同じく縦320 / [`3-detail-rows.webp`](3-detail-rows.webp) 詳しい窓とセットの行 / [`4-family.webp`](4-family.webp) モンスターカードと並べた所 / [`5-yoko.webp`](5-yoko.webp) 横と回した横

## 作りの決まり

- 割り当て表の正本は `tools/card/tactic-art/plan.js`。変えたら `node tools/card/tactic-art/make.js`(一覧・頼み文・`82-card-tactics-art.jsx` を作り直す)
- 枠は `97-card-tactics-look.jsx`。形: 条件 = 右へ突き出た継ぎ手 / ブリーダー・モンスター = 左がくぼんだ継ぎ手(並べるとかみ合う) / 基本 = 上下に出っ張った石碑。縁: N 石 / R 銀と青 / SR 金と虹
- 文は今の物だけ。幅が狭い時(縦320の一覧・パックの4列)は、一文の代わりに今ある「カードの名前」を出す
- 撮る・測る: `node tools/card/tactic-art/shoot.js <出力> [--art <仮の絵>] [--sizes tate,s320,yoko,s568,rot] [--only all] [--weight]`

## 絵が届いたら

1. `python3 tools/card/tactic-art/split.py`(確かめ)→ 通ったら `--write`(原本は `received/` にそのまま残る)
2. `node tools/card/tactic-art/make.js` → `node tools/build.js` → `shoot.js` で撮る

## 重さ(246枚の一覧・縦390・CPU を4分の1に絞る・絵は仮)

| | 今 | 新しい枠 |
| --- | --- | --- |
| 開く | 1284ms | 1642〜1824ms |
| 下まで送る(初回・絵を読みながら) | 942ms | 2910〜3198ms |
| 下まで送る(2回目) | 423ms | 849〜859ms |
| JS のメモリ | 29.1MB | 30.3MB |
| 見えている絵の展開 | 0MB | 2.5MB |

まだ今より重い。絵がそろったら、小さい絵を数枚にまとめて読む回数を減らし、測り直す。

## 残り

- 社長: まとめ方(ア 161 / イ 106)と、枠の OK。頼み文をぽっけへ
- 残りの頼み文(第1便の質を見てから)・本物の絵で撮り直し・重さを減らす・パックくんの新しい開ける画面に入れた時の見え方
