# 最後の通しの道具

作業用の場所(リポジトリの外)へ写して使う。外の網は全部切り、Service Worker も止まる。保存は、撮るブラウザの中だけ。
名前の終わりの .txt は、写す時に取る(`for f in *.txt; do mv "$f" "${f%.txt}"; done` の後、`narabi` だけ `narabi.txt` へ戻す)。この枝は main へ入れない。

```
export KIT_OUT=<出力の置き場>
node tools/build.js && bash snap.sh saigo          # 今の版を写し、写しの中だけ公開の印3つを真にする
bash tooshi.sh saigo 3 < narabi.txt                 # 第1〜10話の通し9本(3本ずつ)
bash ato.sh saigo <state-*.json> 844x390 568x320 390x844 320x568
bash waza.sh saigo 844x390                          # 3体の技とボスの技
python3 ichiran.py $KIT_OUT/waza/844x390 <出力の頭> 6
```

`HYOU.md` が見る表。`toru.js` は技を撮る道具(`--perf` で重さ、`--arm 種類:技` で武器の技、`--dyed` で染めた色)。

重さを測る物(`SITE=<写し>` を付けて node で動かす。`--cpu 4` = CPU 4分の1)

- `machi.js --tech もっさま` … 戦いの始まりの重さと、技の絵がそろうまでの待ち
- `hayaoshi.js --press 2000` … 戦いを開いて2秒で技を押し、本物の演奏を通す。演奏中のコマも出る

## 試して分かった事

- 通し1本は 14〜15分(3本同時)。`ato.sh` は2つの大きさ同時で数分
- 「画面の右へ:撃破!」「修行(まだ)」のはみ出しは、通しの記録に毎回出る。画面で見て、本当に切れているかを確かめる
- 「面」の行の `bqmwl bqmwr`(羽)は、羽の無いモッチーでは出てよい
- 技のボタンを続けて押し続けると「選ぶ・外す」をくり返して、待ちの数字がくずれる。1回だけ押す
