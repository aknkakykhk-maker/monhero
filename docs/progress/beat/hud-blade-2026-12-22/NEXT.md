# 続きのメモ(リッタイくん2)

- **1番(判定の字の右ずれ)**: PR #10543。社長の OK 済み・手元の検査 460本 OK。CI は「広い検査(3)」だけ落ちた(撮り比べ「曲えらび(PC)」0.08%。
  手元では4回とも違い0)。`node tools/ctx.js ci-turn rerun 10543` で1回だけ回し直す(main の新しい道具が要るので、1番の枝で打つ)
- **2番(「刃」の見本)**: この枝 `claude/beat-hud-blade`。動画2本と止め絵4枚を窓口へ送った。社長の選びを待つ
- 待つ間にやること: `node tools/mode/rhythm-hud-look-shots.js`(案×大きさ×状態。まだ一度も回していない)→ 重さ(`rhythm-layer-ablation.js --variants now,hud1 --runs 3 --to 24000 --raster 1`)
- 決まったら: 選ばれなかった案を消し、main からの枝へ移す(要るのは `30-rhythm-hud-look.jsx`・`30-rhythm-play.jsx` の hudLook の行・`30-rhythm-stage-canvas.jsx` の ink の行・`60-app.jsx` のデバッグ欄・`parts.json`・`SAVE_DATA.md`)
- 撮影の道具(`tools/`)は使い捨て。`S=` の作業場所を自分の物に直して使う。止まっている間はコマが来ないので、組み立ては「その時刻までに来た、いちばん新しいコマ」を使う
