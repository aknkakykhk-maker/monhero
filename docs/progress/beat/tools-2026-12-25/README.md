# モンヒロビートの見回り・確かめに使った道具(2026-12-24〜25)

作業場所の道が直に書いてあるので、使う前に置きかえる:
`sed -i "s#/tmp/claude-0/s/895607119046/scratchpad#<自分の作業場所>#g" *`

**WebKit は必ず囲い(`../webkit-2026-12-24/offline.sh`)の中で動かす。** 囲いの外では、本番の Supabase へ届く恐れがある。

**本番のファイルで歩く時**: `MIR=<空のフォルダ> ROOT=<今の main の作業場所>` を付ける。本番のファイルを1度だけ取り寄せて使い、Supabase の返事は作り物なので、本番の記録には何も送らない(`walk.js`・`seat.js`・`ring.js`)。版が変わったら `MIR` のフォルダを消してから回す。1回目は取り寄せで遅い。WebKit は囲いの中で取り寄せができないので、先に Chromium で同じ場面を歩いてから同じ `MIR` で回す。マルチは曲がくじで決まるので、取り寄せていない曲が選ばれると「マルチの結果」まで進めない(道具の都合。もう1度回せばよい)。

| 道具 | 何をする物か | 使い方 |
| --- | --- | --- |
| `walk.js`(+`server.js`) | 全部の場面(約50)を歩き、写真と部品の位置を残す | `ROOT=<組み立てた版> offline.sh node walk.js <webkit\|chromium> <出力> --size 844x390 --insets 上,下,左,右 --only solo,song,play,multi,dungeon,endless` |
| `diff.js` | WebKit と Chromium の部品の位置を突き合わせる | `node diff.js <wk の出力> <cr の出力> 9` |
| `sheet.sh` | 写真に名前を付けて並べる | `sheet.sh <フォルダ> <出力の頭> <列> <行> <1枚の幅>` |
| `ring.js` | 曲が始まる前の画面を、全曲・3つの難易度で測る・写す | `ROOT=<版> node ring.js --views 縦390切,横844切 --song <曲> --diff HARD --set '{}' --out <出力>`(写真だけなら `SHOTONLY=1`) |
| `seat.js` | 部屋の曲選びの席の曲名を測る・写す | `ROOT=<版> offline.sh node seat.js <出力の頭>` |
| `prod-walk.js` | 本番を歩く(本番以外への通信は全部止める) | `OUT=<出力> DIFF=SINGULARITY VW=390 VH=844 node prod-walk.js` |
| `prod-pause-hell.js` | 本番で、一時停止 → HELL に変えてやり直すを指で押す | 同じ |
| `dungeon-pause.js` | ダンジョンの演奏 → 一時停止 → 向きのボタンを指で押す | `ROOT=<版> node dungeon-pause.js` |
| `helpcut.js`・`helpseen.js` | ヘルプから、公開が済んで出ない文を外す・見える文が同じかを比べる | `node helpcut.js <版> <頁の id>`(id を省くと数だけ) |
