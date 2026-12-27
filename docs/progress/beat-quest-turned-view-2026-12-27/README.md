# 回した横(「横画面」ボタン)の共通の部品 — 使い方

社長 r1226-245。部品は `monster-hero/src/parts/28-view-turn.jsx`。枝 `claude/gohoubi-turned-view`(まだ main に無い)。

## なぜ崩れていたか
回すのは CSS の transform なので、ブラウザから見た端末は縦のまま。`@media` の向き・高さ・幅、`vh` `vw`、`window.innerWidth` `innerHeight`、`getBoundingClientRect` が、見えている向きと入れ替わっていた。

## 使い方(画面を作る人はこれだけ)
| したい事 | 使う物 |
| --- | --- |
| 画面の `<style>` | `<ViewCss>{…}</ViewCss>`。中身は字だけ。**`@media (orientation:landscape)` などは本当の横のつもりで書けば、回した時も効く**。回した時用の決まりを別に書かない |
| 画面の大きさ | `const { w, h } = viewSize()` |
| 置く場所を測る | `viewRectOf(el)`(`position:fixed` / `absolute` の数字にそのまま使える) |
| 回しているか | `viewTurned()` / 描き直しも要るなら `useViewTurned()` |
| 高さの上限 | `var(--mh-vh)`・幅は `var(--mh-vw)`(回した器が正しい値を入れる) |

- `elementFromPoint` は端末の座標のまま(`getBoundingClientRect` の値を渡す)
- お話の窓の見た目(`70-bootstrap.jsx`)は、`BeatQuestStoryTurn` がビートクエストのお話の間だけ読み替える。ほかのモードのお話は変えていない
- 使える高さ(Safari の帯など)はクロオビくんの受け持ち。まだ1つにまとめていない

## 検査
`node tools/mode/beat-quest-turned-same-check.js [--only map,lab] [--list] [--shots <フォルダ>]`(約1分半)
同じ画面を開いたまま 844×390(本当の横)→ 390×844+回転 に替え、部品1つずつの場所を比べる。3px より大きくずれたら NG。画面を足したら `GROUPS` に1行足す。
2026-12-27: 27画面 × 2つの大きさ(844×390・568×320)で、ずれ0。写真 `844x390-a/b.jpg`・`568x320-a/b.jpg`(左=本当の横・右=回した横)。
まだ入れていない画面: 始まり・相棒えらび・演奏中・EX と合体技の場面・ビートラッシュ・合成と作る。

## 社長の端末(iPhone 390×844・アイコンから開いた全画面・上47 下34)での確かめ
- 28画面を回した横で撮って見た。直した物: 研究所の題が「研…」と切れる(`kenkyujo-dai.jpg`)
- 修行の場の紙: 手元では重なりは出ていない。前は「修行に出る」を紙の下に貼り付ける形で、中身が紙より高くなると上の行に重なる作りだった。今は紙を列の高さいっぱいにし、ボタンは中身の後ろに置くので、重ならない
- 案内の吹き出しが切り欠きの下に入る件は、案内を作り直しているアンナイくんへ渡した
