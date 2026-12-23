# 音の通しの確かめの道具(控え・main へは入れない)

オンガクくん3が 2026-12-23 に、大型アップデートの公開前の確かめで使った物。リポジトリは /home/user/monhero にある前提。

## 使い方

1. 印を全部入れた枝を `git fetch --filter=blob:none --shallow-since=2026-12-15 origin <枝>` で取り(--depth=1 だと組み立てられない)、`node tools/build.js`(約1分半)
2. この枝の `tools/audio/sound-walk/` を、リポジトリの外の作業場所へ写す(`git show` か `git archive`)。下は写した場所で打つ
3. `python3 /home/user/monhero/tools/serve.py 8899 &` を立てる(boot・door・lat2 が使う。ほかは自分で立てる)
4. `SND_VOL=100 SND_OUT=$PWD/x.jsonl node -r ./hook.js <運転手> <引数>` で鳴らし、`node ana.js x.jsonl --v`(まとめ)か `--tl`(時刻の並び)で読む

`SND_VOL` … 効果音とBGMの音量(初めは30・割れは100で見る)/ `SND_PD=1` … click に指の動きを足す(scenes・rites で付ける。boot・door・lat2 では付けない)/ `SND_OUT` は追記なので、前の記録を消してから

| 運転手 | 見る所 | 引数 |
| --- | --- | --- |
| boot.js | 起動の1押し(押せない音が鳴らないか) | なし |
| door.js | 扉の設定で、始める前の試し聴き(「状態 play」なら良い) | なし |
| lat2.js | 下のタブを押してから音まで(SND_VOL は空で) | なし |
| rites.js / rites-dye.js | 神殿の儀式 / 染色。`+` は仲良し度が上がる回。`SKIP=1` で途中でとばす | `"合体,超越,限界突破+"` / `"染色,染色+"` |
| scenes.js | 画面ごと(tools/browser/visual-scenes.js の名前:いる秒数) | `battle-play:10,card-top:3` |
| bt.js | 戦いの技。`-x4` で速さ | `daisuki,act,bolt,multi-x4,Kawazumo.special` |
| bout.js | モンサクの新しい試合(印が切でも出る)。`SP=×4`・`CUT=4000`(とばす) | `--only full` |
| sing.js | ビートを頭から結果まで(曲の長さ+約1分。裏で回す) | `--song battle_5_short --diff SINGULARITY --cpu 1` |
| sweep.js | 合成音の時計を遅らせてエラーを探す | `0.1 0.95` |

`run.sh <音量> <出すフォルダ> <検査…>` … もうある画面の検査を運転手にする

## 読む時に気をつける所

- 名前が `?数字` の音は、区切って流す BGM・曲。`?0.00` と `?` は音の部品の準備で、聞こえない
- `osc 440` は合成音。440 は部品の初めの値で、鳴った高さではない
- 音を止める指示は、記録に0.1〜0.3秒あとに出る。すぐ消えたかは、出口の山(pk)で見る
- 「同じ音の重なり」の se-ui-tap は、運転手が速く押すためで、直後の音が前の音を止める
- 検査を何本も並べると、遅れの数字は当てにならない。遅れは1本だけで測る
- 戦いは、音量100だと山が1.6〜1.7になる。前の本番も同じ

## 2026-12-23 オンガクくん4が足した物

- `beat.js <名前>,<曲のID>,<難易度>,<am|human|perfect|pause|listen|again>` … モンヒロビートを曲えらびから最後まで。perfect はオールマーベラス(結果の声が鳴る)・pause は一時停止→再開→HELL に変えてやり直す→中断・listen は鑑賞・again は結果から「もう1度プレイ」
- `gap.js <記録>` … 曲の途切れ・重い処理・打つ音の遅れ・山 / `pair.js <記録>` … 同時に鳴った打つ音が、指2本で説明できるか
- `pass2.sh <出すフォルダ>` … 組み立て済みの作業場所で、扉・儀式・染色・技・モンサクの試合・ビート・画面を3本ずつ通す。そのあと `ana.js` でまとめる
