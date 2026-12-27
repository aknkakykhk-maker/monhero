# ソウビくん2 のメモ(2026-12-27 22:57・使用枠のため一休み)

**次の1手**: この枝(`claude/soubi2-buhin`)を main に合わせ、`node tools/build.js` → `kit/shoot.js.txt`(枝 `claude/soubi-gear-mihon`)で装備の画面・武器の詳細・酒場を 390×844 / 320×568 / 844×390 / 568×320 / 回した横で撮る。まだ1度も画面で見ていない下書き。

## 済んだ事
- 持ち物の「0」= PR #11214(社長 OK r1226-315・CI 緑・マージ係の束127)。枝 `claude/soubi2-inv-arms` の先端は動かさない
- 属性の印: 3案は選ばれず(r1226-314)。ぽっけへの頼み文を窓口へ渡した。届いたら `BeatQuestElementIcon` の中身を替える(24px 以下は small、上は big)。印の後ろの黒い丸(CSS)も外す。エンくん2へ、入ったら知らせる
- 酒場の並び: 1行足す(r1226-316)= `80-screen-rhythm-quest.jsx` の `BeatQuestTavernOrder` に書いた

## この枝の下書き
- `39-beat-quest-kit.jsx` 共通の部品。決まりは `BUHIN.md`。main に入ったら ナラビくん2・アンナイくん2・ゴホウビくん2 へ知らせる
- `39-beat-quest-gear-board.jsx` 装備の画面(案B + 1行ずつの一覧)。付けたら装備へ戻る・支える武器を失う時の1行・総合力の回る数字は `BeatQuestForceCells`・覚醒と今週のボスは体験版の形でない時だけ
- `39-beat-quest-arm-ui.jsx` 武器の札の装備ランク・「武器の詳細」の大きい窓(r1226-315)

## 残り
- PR は2つに分ける: ①部品 + 武器の札と詳細 + 酒場の1行 → ②装備の画面
- ②で直す検査: `beat-quest-force-show-check.js`(枠は `data-beat-quest-board-slot="arm1"`。付けた後は装備へ戻る)・`beat-quest-gear5-shots.js --arms`。`BeatQuestArmSlots`・`BeatQuestArmWindow` は使われなくなるので消す
- 案内 `gear-slots` の `sel` に `[data-beat-quest-gear="board"] [data-beat-quest-gear-slots]` を足す(アンナイくん2 へ一声)
- 味方だけを助ける技(枝 `claude/bq-first-tech-268`)の `t.help` は、印ではなく短い文。`beatQuestKitTech` で「攻撃しない」の代わりに使う
- 「おすすめ」は総合力。計算の直しは カゲンくん2
- N41(オプションだけ紫)は手つかず
- 検査中に撮影をしない(負荷30になり、撮影も `orient-check --part rot` も時間切れ)

## ブキくん2から(22:59・再開したら次のブキくんか窓口へ返事をする)
- 防具・アクセの詳細(`BeatQuestGearDetail`)の「モッチーでは」の表で「フルコンボのダメ…」と切れる(390×844・刻印つき)。全部読める形に直す(窓口の指示)。部品の PR に入れる。写真: 枝 `claude/bq-buki-gear` の `docs/progress/beat-quest-buki-2026-12-27/shots/E-gear-rank.jpg`
- 同じ武器でも品ごとに技が変わる(枝 `claude/bq-buki-lines`・PR はまだ)。武器の札と詳細に、技の名前か系統の一言を出す: `beatQuestArmName(w, 子)`・`beatQuestArmShort(w.form, 子, w.line)`・`beatQuestArmLineSay(w)`
- 同じ技の武器2本は持てない判定 `beatQuestArmTwinAt` を、装備の画面の `wearing` にも入れる(「同じ技は1本まで」)。`39-beat-quest-arm-ui.jsx` は向こうも触っているので、先に main に入った方へ合わせる

## 窓口から(23:24・始めるのは「再開」の後)
- 社長「防御技とか支援技みたいのは装備についてるの？どういう仕組み？」→ 技が武器に付いている事が画面から伝わっていない。装備の画面と武器を選ぶ一覧で、武器ごとに **役割(攻撃・弱体・守り・回復・応援)の印** と、**付いている技の名前・何をする技か** が一目で分かる形にする
  - 役割は共通の部品に1つ足す(今の `beatQuestKitTags` は 敵に攻撃・味方を回復・味方を強化・味方を守る・敵を弱体 で、呼び名がずれている。5つの役割にそろえ、色と絵の印を付ける)。装備の画面・一覧・持ち物の札・武器の詳細・技セットで同じ印
  - 見出し「戦いで使う技」の横に「技は武器に付いている」と分かる短い1行
