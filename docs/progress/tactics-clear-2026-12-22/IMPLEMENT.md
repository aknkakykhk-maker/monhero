# 本体に入れる人へ(タクティクスバトルの戦いの画面)

決まった形: `6-measured-screens.webp` の**案1**。場所・大きさ・色の値は `src/decided-*.html.txt`(見本の HTML と CSS がそのまま入っている)と `src/decided-*.json`(測った値)を見る。
決めごと・移した先の一覧・直す所の一覧は [`README.md`](README.md)。

## いまの状態(2026-12-22 16:30ごろ)

- 見本: 枝 `claude/tactics-clear-mock-20261222`(資料だけ・PR なし)
- 本体: 枝 `claude/tactics-clear-20261222` を、全画面の一新の枝 `claude/all-screens-refresh-20261222`(0ef15304)の上に切った。本体に入れた(2026-12-22。結果は README の「本体に入れた」)
- 窓口の許し: 「#10518 と `claude/battle-fx-boost-5-foe` が main に入ってから。待つ間に別の枝で先に重ねて作り始めてもよい」
- 極限の条件の帯の直し(枝 `claude/battle-extreme-band-visible-20261222`・d7e65914)は別の件。マージ係7が PR を作って入れる。こちらから push しない

## 作り方の案

- 印は増やさない。JS は `tacticsNewLayout && homeRefreshOn()`(名前の案 `tacticsClear`)、CSS は `html[data-mh-refresh]` + 戦いの根に付ける `data-tactics-clear`。切の端末・タクティクス旧・クラシック・クイックは、いまと画素で同じ
- 新しいファイル `71-tactics-clear.jsx`(parts.json では `71-screen-battle.jsx` の前)に、CSS と新しい部品(上の帯・敵の予告・列の見出し・調べるの窓・WAVE の窓)を置く。`71-screen-battle.jsx` は、ジンくんの枝と同じ所を触るので、差し込む行だけにする。CSS を `42-refresh-stone.jsx` の終わりに足す時は、`refresh<組>Css()` の形で1行だけ(PARTS.md)
- まず並びは CSS で替える。横画面はいまも4体1列なので、その CSS(`BATTLE_LANDSCAPE_CSS`)が手がかり。行動のボタンを手札の下へ移すのも並べ替えだけでできるか先に試す
- 回した横(縦横ボタン)ではバトルに入らない(`releaseScreenOrientation` が必ず戻す)

`71-screen-battle.jsx` の場所(0ef15304 の行番号): 上の帯 2862 / 極限の帯 2924〜2942 / 敵の欄 2944 / 予告 2764 / 舞台 3028 / ログ・ステータス・解析 3055〜3057 / 次に動く先 3090 / 間合いの線 3427 / 強化の列 3533 / 合計ダメージ 3650 / EXの案内 3713 / 盤 3719・3758 / 枠 3996 / 枠の絵 4245 / ライフとガッツ 4307〜 / 操作の列 4369 / 山札 4377 / 行動 4404 / 札 4434 / 技変更 4493〜4499

## 壊してはいけない物

- 名前も置き場所も残す印(ジンくん): `data-boost-ally`・`data-slot-index`・`data-attack-target`・`data-boost-foe`・`data-enemy-art-box`・`main[data-battle-stage]`・`data-boost-over`(舞台と同じ親の中)
- 札を敵の側へ引いて捨てる操作。範囲は `tacticsDiscardGeo` が枠の上の端から測る。案Bでは枠と舞台の間に予告と見出しが入るので、捨てる範囲が予告にかかる。動きを確かめる
- 練習(チュートリアル)の光る所 `battleTutorialSpotClass(...)` と、AUTO の案内
- 計算・敵の動き・点・ランキング・保存。新しい保存は、初めての知らせと技変更の説明の「見た」の印だけ(新しいキー)

## 本体で直す・確かめる所

- [ ] 縦320で札を選んだ時も、敵の顔が見える(合計ダメージの札を小さく)
- [ ] 味方の絵の中心は、マンナカくんの共通の部品(できたら窓口から知らせが来る)。見本では絵の余白を `src/ally-bbox.json` で除いた
- [ ] 見本に無い場面: 味方が1〜3体(空き枠)・AIコピー・シールド・クッキー・トリック・パンドラの2形態・長いマスモンの名前・ガードのまとめ(連撃ガード)・4枚以上置いた枠・∞周回・エコ表示・ムー以外の大きいボス
- [ ] 縦390・縦320・横844・レイド・極限・倍速・AUTO。押せる大きさ・字・味方の絵の高さを、実際の画面で測り直す(比べる値は `src/now-rect-*.json`)
- [ ] 重さを本番と交互に測る(本番以下)
- [ ] 枝ができたら、ジンくん(session_0113GBaDH12mN1AhA69y7fw5)とエンシュツくん(session_0113GBaBmk7NAunrfEMK6a1r)へ。技名の置き場所・数字と当たりの絵の大きさを測り直してもらう
- [ ] 前後の写真を窓口へ → 社長の OK → マージ係7。PR の枝は `node tools/ctx.js ci-turn push`(#10527)

## 撮り方・見本の作り直し

`src/shoot3.js.txt` = 本物の画面(WAVE 1・中盤・ボス × 3サイズ。4番目の引数に CSS を渡すと、その CSS を足して撮れるので、毎回ビルドしなくてよい)。`src/mock.js.txt` → `mk3.py.txt`(`mock2.js` を直して `mock3.js` を作る)→ `sheet3.py.txt`。どれも前の会話の作業場所のパスのままなので、直して使う。助手の顔の絵は `images/assistant/face/myua_normal.PNG`。
撮っている間にビルドすると「新しいバージョンがあります」が画面にかぶるので、同時にしない。
