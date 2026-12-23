# 引き継ぎメモ: 戦いの効果音(ヒビキくん → 次の会話)2026-12-23

次の会話は CLAUDE.md → このメモ → `tools/art-sources/battle-se/README.md` の順に読む。前の会話は読みに行かない。報告は日本語だけで窓口(session_0113GBaCCe57vnmvsZ6f3TFr)へ send_message。

## いまの状態

| 物 | 場所 | 状態 |
| --- | --- | --- |
| 音・表・作る道具・測る道具 | 枝 claude/battle-se-layers の tools/art-sources/battle-se/ | 正本。main には入れない(材料と資料) |
| ゲームの部品 MonsucBoutSe | 枝 claude/monsuc-bout-se(main e03048b8 から) | PR なし。印 RELEASE_FLAGS.monsucBoutNew=false。**窓口の決め(12/23): 絵がそろうまで枝のまま置き、PR は出さない。** 入れる直前に最新の main を取り込み、ビルドしてから広い検査を1回回す(まだ1度も通していない。通したのは新しい検査・構文・モンサクの音の割り当て・部品の純粋さの4つ) |
| 社長に見せた動画 | 枝 claude/battle-se-layers-media | 出し終えた |

- 部品の音と表は、`export-game.py` で正本から書き出す(手で直さない)。検査: `tools/success/monsuc-bout-se-check.js`
- 枝 claude/battle-se-layers の最後の方に、音と関係ない助手ライフの写真のコミットが2つある(検査が撮った物)。main へは入れない

## 社長の決め(12/22〜12/23)

- ビークエの聞き比べは「③重ねた音」→ そのあと「この形で広げる」→ **後回し**(形は枝にある。順番と担当は README)
- モンサク: 「属性関係ないのに属性ぽくしないで。もっと技に合わせたエフェクトで」→ 音つきの見本を見て「この形で広げる」→ 43の技を聞いて「無い・このまま」
- モンサクの新しい試合は「手を抜かないでほしい。サイアク大型アプデに間に合わなくていい」= 出来を優先
- 観客の声と曲の釣り合いは見本のまま

## 待っている事

1. **モッチ砲3つの A 案・B 案のどちらにするか**(社長が前の音に「機械音的」→ `mochi-beam-2.py` で2案。README を見る。決まったら表へ入れ、349技のうち同じ癖の物も直す)
   - 前の音(12/23 ヒビキくん2 が作り直し。動画 `mochi-beam-3-se.mp4`・作り方 `tools/art-sources/battle-se/mochi-beam.py`)
   - 光線は、終わりの時刻の 0.15秒前から細くなって、終わりの時刻で消える(絵のコマで確かめた。`SOUND-TIMES.md` の「0.16秒で細くなる」も同じ意味)
   - エンシュツくん2 は `monsuc-table.json` を自分の部品で読むつもりでいる。**読む部品 MonsucBoutSe がもうあるので、二重に作らないよう先に相談する**
2. 同じ人から、絵を作り込んだ技が順に届く。その技の時刻に合わせて音を直し、表 → `final.py` → `export-game.py` → 検査 → 2つの枝へ push → 返す
3. 遅れずに鳴らす口(now)は枝 claude/ui-se-release。入れる順は ui-se-release → 音の部品 → 新しい試合(窓口も控えた)

## 残りの仕事

- 割れ止めの相談(12/24 20:00 の後): オンガクくん2(session_0113GBaCHqMy9SYY6u9GMd1B)。入れば `master` を -4 → -2
- WAVE のあとの結果の音: オイワイくん2(session_0113GBaFG1ZNcVQg5HnZM6cg)が見本を窓口へ出す所まで済み。音は `result/`
- ゲーム全体の一覧: `ALL-GAME.md`。戦いの後で
- タクティクスの技の音の見本: まだ。演出の担当はジンくん2(session_0113GBaBr4KM77Bie2brBBGJ)。窓口の指示を待つ

## はまった所

- 音を足す・替えると、`node tools/build.js` が `14-audio.jsx` に合い札(ファイルごとの番号)を書く。**部品の枝にはその変更もコミットする**。ui-se-release と同じ所でぶつかったら、手で直さず、取り込んだ後にビルドし直す

- 検査は、先に `node tools/build.js` をしてから回す(配信物が古いと、関係ない検査が20本以上落ちる)
- 枝の切り替えは、画像と曲の取り寄せで止まる。`git worktree add --no-checkout` と `git sparse-checkout` で要る所だけ出す。tools/node_modules はリンクする
- ブラウザの検査は同時に2本まで(ポートがぶつかる)
- この会話では耳で聞けない。数字で確かめ、良し悪しは社長に聞く。報告にもそう書く
