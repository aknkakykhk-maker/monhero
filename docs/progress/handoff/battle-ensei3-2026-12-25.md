# 引き継ぎメモ: バトル部「遠征」(2026-12-25・エンセイくん3 へ)

次の会話は、CLAUDE.md → `docs/depts/battle.md` → このメモ、の順に読む。前のメモは `battle-ensei2-2026-12-24.md`(同じ枝。社長の言葉と、決めた数字の元)。

## いまの状態
- 公開の PR #10758 は 12/25 0:54 に main へ入った(マージ 53c5feafa)。本体は #10745・束 #10755。公開の印 `EXPEDITION_RELEASE` は入
- 社長の決め: 公開 r1223-535 / 離れた時は倒したWAVEのぶんまでもらえる r1223-536 / 写真 r1223-542

- 本番の確かめ(12/25 1時すぎ・版 00:54・Chromium 縦390・外への通信は全部止めた): 力だめし3周 → 速さ → 出発 → ホームの札が数に替わる / クイックの∞からモンヒロビートへ移る → 「クイックを終えました」が出て、ダイヤが1000 → 1084、戦いへ戻されない。どちらもエラー0。受け取りは本番では通していない(手元だけ)

## 遠征のしくみ
- ゲームの画面が見えている間、クイックでクリアした全部の難易度に同時にたまる。数えるのは1つの画面だけ(`expeditionWatchTime`)
- 速さは難易度ごとに、続けて3周の時間で決まる(30秒〜2分20秒・記録が無い時は2分)。曲・カード・プロ・ジャックの「○周ぶん」もここへ足される
- 受け取り(`claimExpedition`)は、遠征・ダイヤ・持ち物・クリア回数・経験値・マスモンをまとめて書き、1つでも書けなければ全部を元に戻す。保存は `mh_expedition_v1`

## 作り(名前で探す)
- 離れたら締める: `60-app.jsx` の `settleQuickAnywhereRun` のすぐ下の effect。`quickBackgroundOff`(= `expeditionOn()`)が入の時だけ動く。配っている最中は待つ / WAVE10 を倒した直後は `handleNextWave` でクリアとして配る / ほかは `handleGiveUp({ silent, waveDown })`
- 着いた画面の知らせ: `quickLeaveNotice`(ホームへ着いた時は、いつもの札)
- 戦いへ引き戻される不具合の元は `runResultFx` の時計。`abandonRunAnimations` で止める(印に関わらず効く)
- 助手の案内の差し替え: `56-quick-guide.jsx` の `quickGuidePagesOf`。台詞は `◯◯.ex` と `g2.6`

## 検査
- `tools/run/expedition-leave-check.js`・`expedition-screen-check.js --trial`・`expedition-core-check.js --browser`。`window.__mhExpeditionPreview` を true / false にすると、入・切を選べる
- 裏で回る前の作りを見る古い検査は `expeditionOffSeed()` で切にしている
- 遠征は、どの画面でも1分ごとに `mh_expedition_v1` を書く。保存を見比べる検査は `expeditionWithoutTime()` を使う(時間のぶんだけ外す。周が増えたら落ちる)
- 探し方: `EXPEDITION_SAVE_MS` を 3000 に縮めた版を作って回すと、時間しだいで落ちる物が出る
- 高いブリーダーLvの検査データは、ホームで「招待状」のお話が始まって札が隠れる。`mh_beat_shop_vip_letter_seen_v1` を付ける
- 遠征の部品で `Math.random` を使わない(撮り比べの乱数の順番がずれて、関係の無い画面が全部違って見える)

## 残りの仕事
1. `tools/browser/visual-intended.json` の19件を消す(main に入ったので。残ると、次に触る PR と夜の検査が止まる)
2. 裏で回す作りの片づけ: `renderQuickAnywhereStrip`・追いつき `CATCH_UP_SPEED`・`xmasNovelQuickBoostNow`・`CardQuickRunDetail` など。いまは印で止めているだけで、コードは残っている。印を戻さないと決まってから消し、古い検査も一緒に片づける。保存のキーは消さない
3. 検査の足し: カードの「自動で始める」を入にしていた人の値が残る事(いまは切の人だけ見ている)。CPU とのカードの対戦で、遠征の周が正しい数だけ増える事(`card-battle-browser-check` ⑧はキーごと外している)
4. iPhone の Safari(WebKit)では見ていない
5. MFバトルカードとプロモードの結果の札「遠征 +○周ぶん」は、本物の画面では見ていない(ジャックは、40周ぶん入る事と札の字まで確かめた)
6. 古い版で周回の途中だった人の、途中の1周だけは入らない(前から、開き直すと同じ)
