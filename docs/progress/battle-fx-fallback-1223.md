# 控え: カードバトルだけ、強化した技の演出を切る(2026-12-23 ジンくん4)

公開の後に「カードバトルで落ちる・重い」という知らせが来た時に、すぐ替えるための控え。
**替えるかは窓口が決める。それまで main に入れない。**

## 何が変わるか

- カードバトル(チャレンジ・プロ・クイックなど): 技・会心の判・数字が、今までの演出に戻る。描く面(WebGL)を作らない
- タクティクス系の戦い: 強化した演出のまま。**タクティクスで落ちる知らせには効かない**(その時は公開の印 `BATTLE_FX_BOOST` を切に戻す)
- メモリの少ない端末(4GB 以下)は、どの戦いでも今までの演出のまま(#10653 の条件を残してある)
- 保存・ランキング・ダメージの計算には触れない

## 替え方

枝 `claude/battle-fx-tactics-only-2-1223`(古い `claude/battle-fx-boost-tactics-only` は使わない。main とぶつかる)。

1. 枝に切り替えて `node tools/merge-main.js`(最新の main を取り込む)
2. `24-battle-fx-boost-gl.jsx` の `battleFxBoostOn` でぶつかったら、`!battleFxBoostCardNow` と `fxLowMemoryDevice()` の両方の条件を残す
3. `node tools/build.js` → `node tools/run-checks.js --changed`
4. `ctx.js ci-turn push "<題>"` で PR を出し、先端をミハリへ送る。CI と OK がそろったら、窓口の合図でマージ
5. この時は遊ぶ人の画面が変わるので、更新履歴が要るかを窓口に聞く

戻す時は、`BATTLE_FX_BOOST_TACTICS_ONLY` を `false` にする。

## 確かめた事

- 束6(#10659)が入った main `2ff48ba6` と、フロリエルの直し(`e3ef75b2`)の上で、ぶつからずに当たる
- 検査機で、演出を入にして戦いを始めた: カードバトルは面が作られない・タクティクスは作られる(どちらもページのエラー 0)
- まだ: 公開の印が入った main の上で当たるか / 実機
