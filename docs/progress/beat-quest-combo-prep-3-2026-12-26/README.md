## 引き継ぎ

**山14　d55「もふもふ頂上決戦」の再提出**　[横のMP4](d55/844x390.mp4)　／　[縦のMP4](d55/390x844.mp4)　／　[手本と20コマずつ比較](d55/kurabe.jpg)　／　[5倍拡大](d55/joins.jpg)

2026年12月26日。最初の引き継ぎは `680ba9241`。窓口の20時48分の返事を受けて、担当を山の表に書き、コーデックス17が **d55 のみ**を改訂した。ほか4組は引き継ぎ時点のまま。合格の判定は窓口にお願いする。次の着手前に必ず連絡枝の `queue/pool.md` で担当を確認する。

基準は連絡枝の `requests/bq-combo-reply-all-20261226-2020-claude.md` と `requests/bq-combo-reply-all-2-20261226-2025-claude.md`。優先するのは後者。次の提出時は d01・d02・d05 のどれかと同じ大きさの20コマずつを上下に並べ、各フォルダーに `kurabe.jpg` を置く。d55 には追加済み。ほか4組は未作成。d08 は描画負荷の比較に使う。

### 版と確認範囲

場面は `monster-hero/src/parts/39-beat-quest-combo-s-<組番号>.jsx`。5組を入れた手元の結合コードは構文確認済み。ゲーム画面で発動から次の技選択まで確認したのは、下表の**収録版**。ゴーレム相手、短い掛け合い、手元限定の戦闘。外部通信を遮断した。最新の差分のうち、d33 は縦横の試し描きのみ、t14・d62・d27 は未再生で動作を保証できない。新しい版に以前の確認結果を流用しないこと。

| 組 | 収録版と最新コードの差 | 次に直す所 |
| --- | --- | --- |
| [d55　もふもふ頂上決戦](d55/README.md) | 最新の横と縦の映像を収録した。腕とそでで尾と雲を合わせ、二人で肉球を押し出す。戻ってきた肉球を打ち返したあと、尾を枕にひと眠り。 | [比較の05〜07と17〜20](d55/kurabe.jpg)で、力の受け渡しと眠りに入る仕草の見え方を確認してほしい。 |
| [d33　森のかくれ鬼](d33/README.md) | 動画は `e8c5d671e`。最新は隠れる所、枝を振る所、最後の一枚に寄る。葉を拡大して風を重ね、四発の反動と五発目の吹き飛びを追加。 | 縦で最後の葉が画面端と重なる。提灯に触れる所を中心に置き、枝を振り切る姿勢と、葉が頭に残って気づく落ちを作る。t14 と別の場所にする。 |
| [t14　うそつき勝負](t14/README.md) | 動画は `4a9764b62`。葉の分身に空振りさせハムが背後から殴る。最新は3体の寄り、5320msでの停止、吹き飛びと3体の締めを追加。 | 割り込みが分身の出現とハムの着地を隠さないか確認。葉と光で分身を作る瞬間を大きく。森の中に専用の舞台を作り、最後の一枚が本物に貼りつく仕草を試す。 |
| [d62　星を待つ石](d62/README.md) | 動画は `10c122bde`。鈴の光で星を描き、敵を打ち上げる。最新は鈴と顔、星を刻む面の寄り、4940msから83msの停止、二体が寄り添う終わりを追加。 | 鈴から出た光と石の最初の点が同時に見えるか確認。袖を引く、振り切る姿勢を分け、二つの星を見上げる動きに間を作る。 |
| [d27　千年ばなし](d27/README.md) | 動画は `22eccec7d` の直前に撮った寄り追加前の版。泡が砂時計を返し、敵の飛び込みが止まり、波紋で仲間を支える。最新は語り手から砂時計への寄りと3680msの青い閃光を追加。 | 時間停止の効き目を守り、踏み込みと急停止を大きく。三人目がいない編成も確認。最後に泡の昼景を二人でのぞき込む仕草を検討。 |

### 自己点検

下表は収録版に対する暫定の自己点検。○は見本でその動きを確認したもの。×は不足または未評価。最新の寄りで修正した項目でも、撮り直していないものは×のまま。窓口の合格判定は受けていない。

| 組 | 体 | 2体のからみ | 場所 | 顔 | 敵 | 終わり | 11項目のうち× |
| --- | --- | --- | --- | --- | --- | --- | --- |
| d55 | ○ | ○ | ○ | ○ | ○ | ○ | なし。根拠は[組別の記録](d55/README.md) |
| d33 | × | ○ | × | × | × | × | 1・2・3・4・5・7・8・9・10・11 |
| t14 | ○ | ○ | × | × | × | × | 1・2・3・4・5・7・9・10・11 |
| d62 | × | ○ | ○ | × | ○ | × | 1・2・3・4・7・8・9・11 |
| d27 | ○ | ○ | ○ | × | ○ | × | 1・2・3・7・9・11 |

1 顔への寄り、2 溜め・放つ・当たる・余韻、3 大きな当たり、4 本編の描き込んだ素材、5 敵の動き、6 待つ間の動き、7 決めの姿、8 専用の姿勢を二つ、9 力の受け渡しを大きく見せる、10 固有の場所、11 仕草と短い落ち。「からみ」は連携が見えるか、9 はその瞬間が大きく見えるかを分けた。d27 は次の番を止める技で、敵は空中で止まる。

### 作った体の部品

すべて `monster-hero/src/parts/`。下の例で `o` は参加者の `art`、`x` は中心、`foot` は足元、`h` は身長。顔は原画を使う。

| モンスターとファイル | 動かせる所と使い方 | 注意 |
| --- | --- | --- |
| キュービ　`39-beat-quest-combo-rig-kyubi.jsx` | 尾と提灯。`const [lx,ly]=beatQuestKyubiKit(K)(o,x,foot,h,{fan:.6,sway:.4})` | 先に `beatQuestKyubiPieces(o,X.skin(o,'im'))`。値は−1〜1。反転後の提灯の中心は返り値を使う。 |
| モノリス　`39-beat-quest-combo-rig-monol.jsx` | 天面と側面、正面の反射。`beatQuestMonolKit(K)(o,x,foot,h,{yaw:.25,shine:.6,reflect:glass})` | `glass` は正面を描く関数。中心基準で幅約1。画面のピクセル座標を渡すとずれる。 |
| オリヒメ　`39-beat-quest-combo-rig-orihime.jsx` | 袖、外の尾、鈴と短冊。`const [bx,by]=beatQuestOrihimeKit(K)(o,x,foot,h,{chime:.4,tail:.3,open:.6,lift:.25})` | 先に `beatQuestOrihimeParts(X,o)`。顔と髪は胴と一緒。鈴を振る向きは符号で変え、光の始点は返り値に合わせる。 |
| ヤオビクニ　`39-beat-quest-combo-rig-yaobikuni.jsx` | 右肩から腕、尾びれ。`const [hx,hy]=beatQuestYaobikuniKit(K)(parts,x,foot,h,{lift:.65,flick:.09})` | `parts=beatQuestYaobikuniPieces(o,X.skin(o,'im'))` を準備。肩と尾の重なりを保ち、泡の出発点は指先の返り値を使う。 |

ドリーミィ、ハム、ユグドラシルと敵ゴーレムの部品は既存品を使用。登録は `parts.json` と `39-beat-quest-combo-scene.jsx`。共通部品、公開設定、技の効き目は変更していない。

### 本編素材と試してうまくいかなかったこと

- 起点は `monster-hero/images/`。空と雲は `fx/battle/bq-scene-sky-day.webp` と `bq-scene-sky-cloud.webp`、夜空は同じ場所の `bq-scene-rail-night.webp`。森は `story-bg/bq3_bg_grove.jpg`。
- 光と衝撃は `fx/battle/` の `bq-power-starM.webp`、`bq-power-starV.webp`、`bq-power-starB.webp`。金の当たりと土煙には `bq-power-hit.webp` の部品。葉と風は `fx/battle/leaf-green.webp` と `ui/beat-quest-fx/painted-strike.webp`。炎を主役にした組はない。
- 水辺は `story-bg/bq2_spot_night_reef.jpg`、泡の中は `story-bg/bq2_bg_lighthouse_day.jpg`。氷は `fx/battle/boost-ice.webp`、砂時計は `card-tactics/l/hourglass.webp`。泡と波紋は場面内で描画。水の質感は次の確認点。
- 決め絵を長く映すだけでは誰の技か伝わらなかった。全員を同じ距離に置くと、尾と雲、葉と提灯、鈴と石のつながりが小さくなる。細い葉と軽い傾きだけでは五連撃が読めなかった。
- d55 は手元を明るくしすぎて、受け渡しが見えなかった。光を出す前に一拍置いた。横では耳と足先が収まるように調整し、縦では数値を下に移した。染めた尾の根元も原画から色を取り直す。詳しい比較と実測は [d55](d55/README.md) を参照。
- d08 では構えを寄りで見せ、命中後の変化と終わりの芝居を残している。d55 はこの3点を見直した。ほか4組は引き続き比較が必要。

### 撮り直しと d08 との比較

Linux の撮影用の複製のルートで使う。Node.js、tools の依存一式と Playwright 用 Chromium、FFmpeg、Python 3、unshare、ip を手元に用意する。下の例はネットワーク名前空間を分け、ループバックだけを有効にする。隔離できない環境ではそのまま止める。ゲームは毎回新しいブラウザーで開く。撮影結果と一時的な計測用ファイルは表示された一時フォルダーに残る。作業用の複製で生成した配信用ファイルは提出しない。

```bash
SCENE=d55 unshare --user --map-root-user --net bash -eu <<'LOCAL'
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
change("const IMG={","const IMG={Kyubi:'kyubi.png',Monol:'monol.png',Orihime:'orihime.png',Yaobikuni:'yaobikuni.PNG',")
change("team:art.map(x=>({art:x})),mons:art.map(x=>({art:x}))",
       "team:art.map((x,i)=>({art:x,i})),mons:[...art.map((x,i)=>({art:x,i})),...(id==='d27'?[{i:2,art:await pad(await fitOf('images/monsters/mocchi.png'))}]:[])]")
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

換えるのは先頭の `SCENE=d55`。動画では `--again` で短い掛け合いを選び、技名の出る実戦画面の JPEG と効果音の時刻から毎秒30コマの MP4 を作る。初回を撮るときは `--again` を外し、`tag="$SCENE-$size"` にする。

計測ではプレビューの一時コピーに、足りない4体の画像名と d27 の三人目を足す。通常の `--perf` は50ms間隔で各1回。ここでは両方を横844×390、描画倍率1.5、CPUを4倍に減速、フィルター無効で、200msごとに5回ずつ描いて1画素を読み戻す。CSV の列は場面内時刻、最短値、5回分の値の順で、単位は全て ms。各時刻の最短値から中央値、95％点、最大値を比べる。動画のコマ数は実機の速度を示さない。

収録時は手元の隔離用ブラウザーにファイルを直接渡した。上は引き継ぎ先で同じ条件を組むための既存ツールを使う手順で、このコマンド一式の通し直しは未実施。画像の読込エラーや `NG` が出た場合は結果を使わない。

---

# ビートクエスト　合体技のもう5組

**旧版の通し動画**　[横 844×390](motion-844x390.mp4)　／　[縦 390×844](motion-390x844.mp4)

下の時刻は初稿の通し動画のもの。個別のリンク先は上の収録版で、通し動画とは版が違う。通し動画はどちらも約58秒。実際のゲーム画面で、発動、短い掛け合い、技名、動く演出を順に収録した。毎秒30コマのMP4で、技の効果音が入っている。

| 開始の目安 | 合体技 | 横の動画 | 縦の動画 | 確認資料 |
| ---: | --- | --- | --- | --- |
| 0.0秒 | d55　もふもふ頂上決戦 | [横](d55/844x390.mp4) | [縦](d55/390x844.mp4) | [動きと計測](d55/README.md)・[継ぎ目5倍](d55/joins.jpg) |
| 10.1秒 | d33　森のかくれ鬼 | [横](d33/844x390.mp4) | [縦](d33/390x844.mp4) | [動きと計測](d33/README.md)・[継ぎ目5倍](d33/joins.jpg) |
| 21.6秒 | t14　うそつき勝負 | [横](t14/844x390.mp4) | [縦](t14/390x844.mp4) | [動きと計測](t14/README.md)・[継ぎ目5倍](t14/joins.jpg) |
| 34.0秒 | d62　星を待つ石 | [横](d62/844x390.mp4) | [縦](d62/390x844.mp4) | [動きと計測](d62/README.md)・[継ぎ目5倍](d62/joins.jpg) |
| 43.6秒 | d27　千年ばなし | [横](d27/844x390.mp4) | [縦](d27/390x844.mp4) | [動きと計測](d27/README.md)・[継ぎ目5倍](d27/joins.jpg) |

## 動画で確認したこと

- 5組ともゴーレム相手に、横と縦で発動から次の技を選べるところまで確認した。撮影用の一時的な編成を使い、ゲームの外部通信は遮断した。
- d33 と t14 はゲーム内の森の背景を使った。d62 は鈴の動きと星の軌跡、d27 は時計が止まった後の三体の足元を確認した。
- この作業枝だけの見本。ゲーム側の変更は新しい場面、体を動かす部品、登録に限る。初回の長い掛け合い、他の敵や編成、スマートフォン実機は未確認。

## 組ごとの収録版の描画時間（横）

| 場面 | 中央値 ms | 95％点 ms | 最大 ms | 時刻ごとの記録 |
| --- | ---: | ---: | ---: | --- |
| d08 | 71.2 | 153.2 | 168.1 | [CSV](d08-time.csv) |
| d55 | 94.8 | 128.1 | 137.1 | [CSV](d55/d55-time.csv) |
| d33 | 45.4 | 58.4 | 58.5 | [CSV](d33/d33-time.csv) |
| t14 | 44.5 | 64.5 | 75.4 | [CSV](t14/t14-time.csv) |
| d62 | 66.1 | 95.8 | 104.3 | [CSV](d62/d62-time.csv) |
| d27 | 85.6 | 116.2 | 123.9 | [CSV](d27/d27-time.csv) |

d55 と同時に測り直した [d08](d55/d08-time.csv) は中央値 79.2ms、95％点 204.1ms。上の d08 はほかの4組を測ったときの値。

手本の d08 と同じ手元の Chromium で CPU を4倍に減速し、200msおきに5回ずつ描画した。時刻ごとに最も短い値を採用した。動画はコマごとに時刻を指定して撮影したため、実機の再生速度はこの測定からは分からない。

## 制作前の絵コンテ

[最初の絵コンテ](storyboard.mp4)は各組の決めの絵を12秒ずつ映した無音の資料。以下はその時点の話と絵で、背景、動き、構図にはその後の調整がある。

## d55　もふもふ頂上決戦

> さわれば、勝ち負けが分かる

1. キュービが九つのしっぽを広げると、ドリーミィも負けじと自分のおなかをぽふっ。
2. そっと触れたしっぽが雲に埋まる。ふたりがいっせいに押し返すと、雲と毛が大きな肉球の形にふくらむ。
3. 肉球が敵の胸をどんと弾く。ふたりは引き分け、雲の向こうへ飛ばされたのは敵だけ。

[![九尾と雲から生まれた大きな肉球の一撃](d55/key.png)](d55/key.png)

## d33　森のかくれ鬼

> もういいよ、の声がする

1. ユグが数える間にキュービが葉陰に隠れる。ドラシルがうっかり場所を教え、今度は敵が鬼になる。
2. 敵が見つけたしっぽに飛びかかる。ふたりはひらりと身をかわし、つかんだしっぽは木の葉に戻る。
3. 敵の背後でキュービがちょうちんを振る。ユグドラシルの葉が一枚ずつ金色に光り、五発目が背中に決まる。

[![しっぽを追った鬼の反対側から五枚の光る葉が飛ぶ](d33/key.png)](d33/key.png)

## t14　うそつき勝負

> だまされたのは、だれ?

1. うそをついたことがないと言い張るハムとキュービ。ユグドラシルが木の葉を集め、キュービの明かりでハムそっくりの影を作る。
2. 敵が影に拳を振り下ろす。散った葉の向こうにハムの姿はなく、拳は空を切る。
3. 本物のハムが背後から体ごと踏み込む。渾身の一発で敵の背に光るひびが走り、続く攻撃も深く入る。

[![手前の木の葉に空振りした敵を、反対側から本物のハムが打ち抜く](t14/key.png)](t14/key.png)

## d62　星を待つ石

> 待つのには、なれている

1. 海辺で何を待っていたのか忘れたモノリス。その隣でオリヒメが、りん、と鈴を鳴らす。
2. 一音ごとに星がひとつ、黒い石に映る。最後の星がつながると空から流れ星が降ってくる。
3. モノリスが身を傾けて、星をひとつに束ねて放つ。敵を吹き飛ばしたあと、石の面にふたりの星だけが残る。

[![鈴に導かれた星が石の面を通り、大きな一撃になる](d62/key.png)](d62/key.png)

## d27　千年ばなし

> 昔話が、終わらない

1. ヤオビクニが海辺で、ついこの間の話を始める。三百年前の景色が泡になって浮かぶ。
2. モノリスが話の続きを語る。石に映った砂時計の砂が止まり、飛びかかった敵は時の泡の中で次の番を一度休む。
3. ふたりが思い出を重ねるたび、味方に波紋が広がる。ガッツが戻り続け、攻撃が強まり、助けの効き目が長持ちする。

[![敵は時計の針と一緒に止まり、古い友ふたりを緑の波紋が包む](d27/key.png)](d27/key.png)
