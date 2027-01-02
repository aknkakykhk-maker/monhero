# 引き継ぎ: ビートクエストの EX のゲージと、押した時の演出(r1226-900・906・908)

書いた人: シルシくん。受け取る人: シルシくん2。印(905)とボスの癖(907)は、シルシくんが `claude/bq-shirushi-0102` で仕上げる。

## 社長のことば

- r1226-900「重ねるほど強くする」: 押すと力がたまる音 + ゲージから光が走ってモンスターに集まる。2体・3体と重ねるほど高く・強く。取り消すと、しゅんと戻る
- r1226-906「ゲージ側も動きほしい」: 押したゲージそのものにも動きを。沈んで跳ね上がる・中の光が左から右へ走る・ふちの稲妻が強くなる・「撃つ」が弾んで ✓。先に選んだゲージも一緒に響く。取り消すとしぼむ。**短い1回の動きで、置いている間の描き直しは増やさない**。音の事は言われていないので、今の音のまま
- r1226-908 は、窓口の便で番号だけを受け取った。中身は窓口に確かめる

## コードの取り出し方(ここを間違えると消える)

作った物は全部 `claude/bq-shirushi-0102` のコミット **K = `4afdf67e16819b038f39fc5aa619c5183e2f5ea5`** に入っている。その次のコミット **R**(題「EX の演出をこの枝から外す」)で、EX の分だけを外した。

- 印の PR が main に入った後に、**main から切った新しい枝で `git revert R`** を打つと、EX の分だけが全部戻る(R の番号は `git log --oneline --grep 'EX の演出をこの枝から外す'`)。squash で入って R が見つからない時は、`git fetch origin claude/bq-shirushi-0102` で取り寄せて打つ
- R の番号は **`9eaa5484344de105c41edfe0c32ded57231526ff`**。印の枝の先端で、衝突なしに戻る事を試してある(2027-01-02)。戻すと、この引き継ぎ書と見本の置き場の README も R の前の形に戻る(この書は消える)ので、その2つは `git checkout HEAD~1 -- docs/progress/handoff/bq-shirushi-ex-2027-01-02.md docs/progress/beat-quest-marks-2027-01-02/README.md` で今の物に戻してから進める
- K から枝を切って main を取り込むのは**だめ**。main 側の「外した」が効いて、EX のファイルが黙って消える
- 戻した後は `node tools/build.js`

## 置いてある場所(戻した後)

| 物 | 場所 |
| --- | --- |
| 光(キャンバス1枚・0.72秒で手放す)・ゲージの動きの CSS・音を鳴らす所 | `monster-hero/src/parts/39-beat-quest-ex-surge.jsx`(`BeatQuestExSurge`・`beatQuestExSurgeSe`・`BEAT_QUEST_EX_SURGE_CSS`) |
| ゲージ側の目印 `beat`(`on` 押した・`echo` 響く・`off` 取り消した) | `39-beat-quest-ex-ui.jsx` の `BeatQuestExGauge` |
| 押した時のつなぎ(`surge`・`exToggle`・`exCancel`・`exBeat`) | `39-beat-quest-battle.jsx` |
| 先読み | `39-beat-quest-fx-se.jsx` の `beatQuestFxSeLoad` |
| 音 4本 | `monster-hero/audio/se-bq-ex-up-1〜3.mp3`・`se-bq-ex-off.mp3` |
| 音の作り方(自作・numpy だけ) | `python3 tools/art-sources/battle-se/beatquest-ex-up.py monster-hero/audio` |
| 見本の動画(縦は 906 の動き入り・横は 906 の前) | K の `docs/progress/beat-quest-marks-2027-01-02/ex-kasaneru-tate.mp4`・`-yoko.mp4` |

音: 1体 ミ → 2体 ラ → 3体 高いド♯(3つ目で和音がそろう)。上がり切るのが 0.29〜0.32秒で、光が着く時(`BEAT_QUEST_EX_SURGE_T.hit` 315ms)とそろえてある。**どちらかを動かす時は両方動かす**。大きさは -4.8dB(`BEAT_QUEST_SE.master` + 1)。

## 撮る道具

```
node tools/mode/beat-quest-mark-shots.js --out <フォルダ> --size 390x844 --film <mp4>   普通の速さ・音つき(約25秒で撮れる)
node tools/mode/beat-quest-mark-shots.js --out <フォルダ> --size 390x844 --touch        指で押して確かめる
```

動画は時計を止めて30コマずつ進めて撮るので、なめらか。録った音は、押した時の音だけ(戦いの曲は入らない)。1体・2体・3体のコマは `<フォルダ>/ex-n1-…jpg` に残る。

## 出来ている事・まだの事

- 出来ている: 900 の光と音(3つの大きさ)。906 は一通り作り、縦 390x844 の動画を撮った所まで
- **906 のコマを見て気づいた事(直していない)**: ①沈む時にゲージが白く飛び、「撃つ」が読めないコマがある(光の玉が上に重なる) ②✓ が大きく弾む時、ゲージの右の端からはみ出て切れる(3体目) ③横 844x390 と 320x568 では、906 の動きをまだ撮っていない
- まだ: 906 の検査(`beat-quest-ex-check.js`・`beat-quest-heat-check.js`・`beat-quest-fx-se-check.js` など)・更新履歴・ヘルプ・gate
- 戦いの計算・保存・順位には触れていない

## 気づいた事

- 満タンのゲージは `transform: skewX(-7deg)` を持つ。動かす時は `scale`・`translate` を別に使う(transform を上書きすると傾きが消える)
- 同じゲージを続けて押すと、同じ名前の CSS アニメーションは始まり直さない。だから `-a`・`-b` の2つの名前を交互に使っている
- 320x568 で撃つ板を開くと、戦場の味方の姿は消える。光の行き先は、撃つ板の中のモンスター(`.bqx-s .who`)にしてある
- iPhone で canvas の filter は効かない。光は、色ごとに1回だけ描いた玉の絵を重ねている
- 演出「なし」の人は音だけ。動きを減らす設定の人は光も動きも出さない
- この環境の build は約75秒。`--css "<CSS>"` を撮る道具に渡すと、見た目だけなら作り直さずに試せる
