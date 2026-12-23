# 引き継ぎメモ: モンサクの技の音(ヒビキくん2 → 次の会話)2026-12-23 11時半

次の会話は CLAUDE.md → このメモ → `tools/art-sources/battle-se/README.md` の順に読む。前の会話は読みに行かない。会話・報告・コミットは日本語だけ。
窓口: session_0113GBaCCe57vnmvsZ6f3TFr(send_message)。

## いまの状態

| 物 | 場所 | 状態 |
| --- | --- | --- |
| 音・表・作る道具・測る道具(正本) | 枝 claude/battle-se-layers の tools/art-sources/battle-se/ | main には入れない |
| ゲームの部品 MonsucBoutSe | 枝 claude/monsuc-bout-se(68af605c) | 印 RELEASE_FLAGS.monsucBoutNew=false・PR なし。絵がそろうまで枝のまま。入れる直前に最新の main を取り込み、ビルドして、広い検査を1回回す(まだ1度も回していない。通したのは `monsuc-bout-se-check.js` と構文だけ) |

絵に合わせて音を付けた技は102(大パンチなど基準の7・ライガー16・モッチー14・ピクシー/ミア17・剣士モッチー18・ザン12・詠姫18)。ほかの技は、種類ごとの前の音のまま。

## 社長と窓口の決め(12/23)

- 音は「機械音的」にしない: 録音を主役に、絵の動きに合わせて変わる音。一定の高さで鳴り続ける合成を主役にしない。属性(火・雷・氷・水)の音は、名前がそう言う技だけ
- モッチ砲3つは「A 風と息」。帯の音は `band-cloth`。どちらも決まり。公開中の帯の音 `se-cb-cutin` は変えない
- 技の音は「そのまま確認無しで進めていい」。聞き比べの動画は要らない。対象はモンサクの新しい試合の技の音だけ。公開中の音・ほかの場面の音は、今までどおり聞く
- 新しい素材は、CC0 など表記の要らない物だけ。いまの102技は、リポジトリの中の素材だけで作った
- **絵が決まってから音を付ける技(いまは作らない)**: 詠姫18技(絵が作り直し。できた音は残してよい)/ スターバースト・ストリーム / ガッチョ・ガッチャー・超ガッチョ / もっちゃん・もっさま・もっさまん・エアリアルもっちゃん・もっさんスピン・バーストもっさま / 宵闇ざくら / ダークホウスト / アクシズバレット

## 次にする事(この順)

1. **本数を減らす作り替え**(窓口の答え): 当たり・風切り・足音のような短い音は共通の部品を使い回し、鳴らす時の高さ・大きさ・重ね方で差を付ける。1技ずつ新しく作るのは、その技の主役の音だけ。**目安は349技で8MB以下**。違いが減るなら無理に守らず、数字を付けて窓口に相談
   - いま: 802本・6.9MB(うち作り込んだ技の `v-*` が約550本)。1技あたり5本ほど。このままなら約16MB
   - 部品には、まだ「高さを変えて鳴らす」口が無い。`seFileHandle` に高さ(rate)を渡せるかを先に見る。表の行に5つ目(高さ)を足し、`final.py`・`all_techs.py`・`clip_mix.py`・部品の `lay` を同じ決まりにする
   - 新しい家族の音を作る前にこれを決めると、二度手間にならない
2. **事前ダウンロードから `se-mb-` を外す**(窓口の答え・この担当が受け持つ): `tools/build-asset-manifest.js`。PR #10619 が同じ一覧まわりを直しているので、main に入ってからその上に。ほかの音の事前ダウンロードが変わらない事を検査に足す
3. **音が間に合わない時は、試合を止めずに無音で進める**: 表や音が読めない時は今も無音で進む。遅れて読み終わった音が、絵とずれて後から鳴らないか(例: 120ms より遅れたら鳴らさない)は、まだ見ていない
4. 届いている絵の音: イルミネ・ドリーミー18技(枝 claude/monsuc-boutfx-waza-o・illumine.js・社長の答えはまだ聞いていない)
5. 掌打に変わった3技(枝 claude/monsuc-boutfx-waza-mi・mocchi.js・動画 waza-mi/gatcho.mp4)。窓口が「絵が決まってから」と言っている物なので、作る前に決まったかを聞く。前の頭突きの音は使わない
   - ガッチョ: slap 0(ぺたっ)→ don 90(ドン。本命)→ skid / ガッチャー: 掌打2発(0・270。2発目が強い)→ seat 860 / 超ガッチョ: 軽い連打10発(だんだん速く)→ pull 740 → 最後の1発 1000(大きい)→ crash 1330
6. ピクシーのアストラルレイ(fireEnd 560)とザンのアクシズバレット(final 676)は、最後の直しの後の時刻をまだ読んでいない。`pull-moves.py` を回せば入る。名前も half・final に直してもらった

7. ザンの2技は、別の技に作り直された(枝 claude/monsuc-boutfx-waza-o・動画 waza-o/zan-2moves.mp4・12/23 11時23分の知らせ)。いま部品に入っている音は前の絵の物なので使えない。上の「絵が決まってから」の技なので、決まったかを聞いてから作る
   - ダークホウスト: 花びらは無くなった。超高速で7回突きぬける → 一瞬静まる → 連撃 → 大きくはじける(marks: crouch・vanish・dash 7つ・stand・hush・flick・rush 4つ・burst・fall。m と stop も変わった)
   - アクシズバレット: 弾は撃たない。赤い光をまとって体ごと突っこむ、重い直接攻撃(marks: sink・glow・glowEnd・shot・pierce・shock・land・fall。m は [0, 300]・stop 170)

## 絵を作る人

- 合わせ役: エンシュツくん3(session_0113GBaDHsNVQYjPaL3czFke・枝 claude/monsuc-boutfx-20261223)。部品へつなぐのもこの人。`move(q)` に `fam`(種類)と、瞬間の名前と時刻がそのまま入ってくる約束(37487e4a で入った)
- ワザミくん(session_0113GBaEeb5vygcNYA7wqYMp・枝 claude/monsuc-boutfx-waza-mi)/ ワザオくん(session_0113GBaB7DrTXZRSjesqoxFk・枝 claude/monsuc-boutfx-waza-o)
- 送ってもらうのは「枝・技の名前・動画の場所」だけ。時刻は道具が読む。瞬間の名前に mid・last・hit・multi は使わない約束

## 1家族の進め方(道具は全部 tools/art-sources/battle-se/)

1. 会話のはじめに1回: `bash tools/art-sources/battle-se/setup-work.sh <置き場>`(以後 `WORK=<置き場>` `REPO=<リポジトリ>`)
2. `python3 pull-moves.py origin/claude/monsuc-boutfx-20261223 origin/claude/monsuc-boutfx-waza-o origin/claude/monsuc-boutfx-waza-mi` → `moves-marks.json`。新しい種類が増えたら `node owners.js <絵の枝>`
3. `monsuc-moves.py` の終わり(`save_sources()` の前)に音を足す → `python3 monsuc-moves.py ../se-library/opengameart <出す先> <名前の頭> …`(足した分だけ作れる)→ mp3 を `monsuc/` へ写す → 根で `python3 tools/art-sources/battle-se/merge-sources.py <出す先>`
4. `moves-assign.py` の ROWS に行を足す → `moves-assign.py` → `measure/fit_crit.py` → `moves-assign.py`
5. 確かめ: `measure/final.py`(山 1.0 以下)・`measure/moves_check.py`(×2 も 1.0 以下・音の無い瞬間)・`measure/similar.py`・`measure/head.py`
6. `ship.sh "<見出し>"` が、2つの枝へのコミット・ビルド・検査・push までする(使い方はファイルの頭)

## はまった所

- 当たった瞬間の音は、必ず `hit`(または multi・mid・last)に置く。`clamp: 0` のような名前に置くと、部品の検査が「当たる時に鳴らない」と止める
- `{m}` は 1〜3 の3本、`{n}` は 1・2 の2本がそろっている時だけ
- 同じ名前の技をちがう種類の子が持つ物が4つ(かみつき・ひっかき・体当たり・コンビネーション)。表は「種類/名前」で分けてある
- 当たりの後ろが大きい技は、会心で当たりを下げると小さく聞こえる。`fit_crit.py` が技ごとに決める
- `monsuc-moves.py` の `SEED=True` より前の音は、乱数を順に使う。途中に足すと後ろの音が全部変わる
- 枝を替えると `tools/art-sources/battle-se/` が消えるので、そこに居たまま替えない(リポジトリの根で動かす)
- この会話では耳で聞けない。数字で確かめ、報告にもそう書く

## 後回し・ほか

- 同じ音の行を使い回している技が、まだ132(44組・`similar.py`)。トリオビーム4つ・キス・求愛の組は音が近い(0.96〜0.97)。熱視線・超熱視線・フラワービーム・メテオストーム・スターボム・ドクロビームとメガレイ系には、一定の高さの音が少し残る。どれも、その技の絵が届いた時に直す(窓口の決め)
- 割れ止めの相談(12/24 20:00 の後): オンガクくん2(session_0113GBaCHqMy9SYY6u9GMd1B)。入れば `master` を -4 → -2
- 遅れずに鳴らす口(now)は枝 claude/ui-se-release。入れる順は ui-se-release → 音の部品 → 新しい試合。`14-audio.jsx` がぶつかったら、手で直さずビルドし直す
- WAVE のあとの結果の音: オイワイくん2(session_0113GBaFG1ZNcVQg5HnZM6cg)が見本を窓口へ出す所まで済み。音は `result/`
- ビークエの音は社長の決めで後回し(README)。ゲーム全体の一覧は `ALL-GAME.md`。タクティクスの技の音の見本は、まだ(窓口の指示を待つ)
