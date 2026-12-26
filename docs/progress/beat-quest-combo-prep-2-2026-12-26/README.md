## 引き継ぎ

山12はここで止め、続きはクロードへ。作業枝 `claude/codex-bq-combo-prep-2-20261226` の `1f37b5566` までに、話3行と横の決め絵 `key.png` を5組分作成した。窓口の動画へ進む返事は受領済み。5組とも専用の場面、体の部品の追加、登録、縦横の動画、継ぎ目5倍、重さの測定、比較画像は未着手。下の絵は静止画。撮影用の場面はまだ動かない。

### 組ごとの現状と次の作業

20:25 の基準で、×は動く画面で確かめられない未評価を含む。11項目は順に、顔の寄り、溜めから余韻、大きな命中、本編素材、敵の動き、待機動作、決めの姿、技専用の姿勢2つ、力の受け渡し、固有の場所、仕草と落ち。各組ともまず窓口の `requests/bq-combo-prep-2-reply-20261226-claude.md` の修正指定を読む。次の欄は演出案。

| 組・絵の版 | 体 | からみ | 場所 | 顔 | 敵 | 終わり | 11項目の× | 次に見せたい動き |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| d44　72cac53c7 | × | × | × | × | × | × | 1〜11 | かさを傾けて絞り、スプーキーが両手で受ける寄り。あめの目が開いてから敵の胸に当たり、ひびが残る。 |
| t03　84292e56e | × | × | × | × | × | × | 1〜11 | 舞台の光の中でハムが煙に変わる。敵が拳を振り抜き、背後で耳だけが先に現れる。 |
| d51　cb3f8c438 | × | × | × | × | × | × | 1〜11 | つるに乗せたいもを息で焼き、熱がる反動で投げる。攻撃と仲間へ戻る半分の行き先を分ける。 |
| d18　c5bdac799 | × | × | × | × | × | × | 1〜11 | 箱の空っぽな内側を見せ、拍手でふたが跳ね、手品師が驚く。受け取った仲間の動作で回復を伝える。 |
| t07　1f37b5566 | × | × | × | × | × | × | 1〜11 | かさの鈴からクリーム、葉の屋根へ。三体でお菓子を囲み、ひと口食べた仕草と木もれ日で締める。 |

同時に進めず、まず1組の横動画で体験版 d01・d02・d05 のどれかと同じ大きさの20コマずつを上下に並べて `kurabe.jpg` にする。窓口確認後に次の組へ。既存の体の部品は `monster-hero/src/parts/39-beat-quest-combo-rig-*.jsx` の mel-whip、spooky、ghost、ham、yggdrasil などを参照。この枝で作った体の部品、動画用に組み込んだ水・氷・炎・光・煙の素材、撮影での失敗例は現時点ではない。決め絵だけで動きの連続性は判断できない。

### 撮り直しと d08 との比較

対象の場面と登録を追加してから、Linux の撮影用の複製のルートで使う。Node.js、tools の依存一式と Playwright 用 Chromium、FFmpeg、Python 3、unshare、ip を手元に用意する。下の例はネットワーク名前空間を分け、ループバックだけを有効にする。隔離できない環境ではそのまま止める。ゲームは毎回新しいブラウザーで開く。撮影結果と一時的な計測用ファイルは表示された一時フォルダーに残る。作業用の複製で生成した配信用ファイルは提出しない。

```bash
SCENE=d44 unshare --user --map-root-user --net bash -eu <<'LOCAL'
ip link set dev lo up
unset http_proxy https_proxy all_proxy HTTP_PROXY HTTPS_PROXY ALL_PROXY
export BQ_ROOT="$PWD" OUT="$(mktemp -d)"
echo "$OUT"
node tools/build.js
for size in 844x390 390x844; do
  tag="$SCENE-again-$size"
  node tools/mode/beat-quest-ex-shots.js --scene "$SCENE" --again --foe Golem \
    --size "$size" --film --out "$OUT/$tag"
  node tools/mode/beat-quest-scene-video.js "$OUT/$tag" "$tag" "$OUT/$tag.mp4"
done
python3 - <<'PY'
from pathlib import Path
import os
p=Path('tools/mode/beat-quest-scene-preview.js').read_text()
def change(old,new):
    global p
    assert old in p, old
    p=p.replace(old,new,1)
change("const IMG={","const IMG={Plant:'plant.PNG',Melody:'melody.png',")
change("executablePath:'/opt/pw-browsers/chromium'","executablePath:fs.existsSync('/opt/pw-browsers/chromium')?'/opt/pw-browsers/chromium':undefined")
change("const r=await p.evaluate(async([a,b])", "await p.waitForTimeout(300);const r=await p.evaluate(async([a,b])")
i=p.index("for(let t=a;t<b;t+=50)")
j=p.index("return o;},[from,to]",i)
p=p[:i]+"""for(let t=a;t<b;t+=200){
  const v=[];
  for(let k=0;k<5;k++){
    const s=performance.now(),c=paint(t);
    c.getContext('2d').getImageData(0,0,1,1);
    v.push(+(performance.now()-s).toFixed(3));
  }
  o.push([Math.min(...v),t,...v]);
  if(o.length%2===0)await new Promise(r=>setTimeout(r,0));
}"""+p[j:]
change("const v=r.map(x=>x[0])", "fs.writeFileSync(process.env.OUT+'/'+id+'-time.csv',r.map(([m,t,...v])=>[t,m,...v].join(',')).join('\\n'));const v=r.map(x=>x[0])")
Path(os.environ['OUT'],'preview.cjs').write_text(p)
PY
for id in d08 "$SCENE"; do
  node "$OUT/preview.cjs" "$id" --size 844x390 --foe golem.png --nofilter --perf
done
LOCAL
```

換えるのは先頭の `SCENE=d44`。動画では `--again` で短い掛け合いを選び、技名の出る実戦画面の JPEG と効果音の時刻から毎秒30コマの MP4 を作る。初回を撮るときは `--again` を外し、`tag="$SCENE-$size"` にする。

計測ではプレビューの一時コピーに、プラントとメロディの画像名を足す。通常の `--perf` は50ms間隔で各1回。ここでは両方を横844×390、描画倍率1.5、CPUを4倍に減速、フィルター無効で、200msごとに5回ずつ描いて1画素を読み戻す。CSV の列は場面内時刻、最短値、5回分の値の順で、単位は全て ms。各時刻の最短値から中央値、95％点、最大値を比べる。動画のコマ数は実機の速度を示さない。

山12の動画は未収録。上は引き継ぎ先で同じ条件を組むための既存ツールを使う手順で、このコマンド一式の通し直しは未実施。画像の読込エラーや `NG` が出た場合は結果を使わない。


---

# ビートクエスト　合体技の次の5組

窓口確認用の絵コンテ。横画面で決まる一瞬を、原画と場面の描画部品で描いた。絵はタップで拡大できる。技名とひとことは指定の名前表、役割はゲーム内のせりふに合わせた。以下の演出は案で、ゲームの動作や数値は変えていない。

## d44　お菓子くれなきゃ大目玉

> くれないなら、こっちから

1. メルホイップがかさの先でクリームを絞り、スプーキーに山盛りのあめを渡す。
2. お菓子をくれない敵を見つけたスプーキーが、あめを一つに丸めると、大きな目がぱちりと開く。
3. スプーキーが目玉あめを打ち込む。敵がのけぞり、胸に残った光のひびが次の一撃のねらい目になる。

[![クリームをまとった目玉あめが敵の胸にぶつかり、光のひびが走る](d44/key.png)](d44/key.png)

## t03　大びっくり返し

> 消えた！と思ったら、うしろ

1. ゴーストが手品の客を募り、スプーキーがハムを舞台の光の輪へ招く。
2. 敵が殴りかかる寸前、ゴーストがハムを煙に変える。敵のこぶしは煙を抜け、手品師のふたりもハムを見失う。
3. 敵の背後で耳がぴょこん。飛び出したハムの一発が、振り切った敵のがら空きの背中に決まる。

[![煙を突き抜けた敵のこぶしと、反対側から飛び出したハムの反撃](t03/key.png)](t03/key.png)

## d51　ほくほく焼きいも爆弾

> あついうちに、めしあがれ

1. プラントがつるで差し出したいもを、ミタラシがひと息で真っ赤に焼き上げる。
2. 熱さに跳ねたプラントが、しならせたつるで焼きいもを敵に投げつける。
3. 命中したいもがぽんと割れる。敵は爆風で吹っ飛び、跳ね返った半分を分け合った仲間はライフとガッツが戻る。

[![焼きいもが敵に命中し、湯気を立てた半分が仲間のもとへ戻る](d51/key.png)](d51/key.png)

## d18　びっくりクッキー

> 驚いてくれて、ありがとう

1. ゴーストが空っぽの箱を見せると、メロディーが目を丸くして拍手する。
2. うれしくなったゴーストがもう一度ふたを取る。焼きたてのクッキーが飛び出して、今度は手品師がびっくり。
3. メロディーがふわりと弾むクッキーを仲間に配る。ライフとガッツが戻り、攻撃に勢いがつき、敵の一撃もひらりとかわせる。

[![開いた箱から回復の印を焼き込んだハートのクッキーが飛び出す](d18/key.png)](d18/key.png)

## t07　世界樹のお茶会

> クッキーに、クリームと木かげ

1. メロディーがクッキーを並べ、かさの鈴をちりんと鳴らして仲間を呼ぶ。
2. メルホイップがクリームを絞ると、ひと口でみんなのライフが満ち、力が湧いてくる。
3. ユグドラシルが頭上いっぱいに葉を広げる。木かげが敵の攻撃をやわらげ、こぼれる木もれ日がそのあとも仲間を癒やす。

[![クリームをのせたクッキーを囲む3体を、光る葉の屋根が守る](t07/key.png)](t07/key.png)
