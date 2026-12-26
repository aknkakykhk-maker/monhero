# 合体技を画面いっぱいに見せる手順

まず [水の手ほどき](d25/compare.mp4) の下半分を音つきで見てください。先生が凍らせる前は水が動き、砕く前は水も敵も止まり、割れると敵の体が上へ抜けます。敵の顔を隠すほど広げるのは当たった瞬間だけです。回復なら [朝つゆのしずく](d52/compare.mp4)、受けて返すなら [雨やどりの大樹](d45/compare.mp4) の下半分が見本です。

## 1　絵を先に用意する

実装は `monster-hero/src/parts/` の `39-beat-quest-combo-s-d25.jsx`。同じ枝なら `beatQuestLakeCutStage` と `beatQuestLakeFilm` を参照できます。他の枝では既存の `39-beat-quest-combo-cuts.jsx`、`39-beat-quest-combo-power.jsx` を直接使えます。下は必要な部分だけの例です。組固有の `team`、`warm`、`rigs`、`make` は残してください。

```js
const inks = ['I', 'B'], what = ['star', 'glass'];
const stage = {
  team: [[], []], foe: ['im', 'frozen'],
  lit: { frozen: ['#5bafff', '#c0fbff', -7, -6, 1] },
  sheets: ['fire', 'water', 'ice', ...beatQuestPowerSheets(['B'], what)],
  tex: ['gW', 'gC', 'streak', 'bgB', 'bgI',
    ...inks.flatMap(c => ['fxPan' + c, 'fxBurst' + c, 'fxFlame' + c]),
    ...beatQuestPowerTex(['B'], what)],
  make: Q => ({ ...beatQuestCutArt(Q, inks), ...beatQuestPowerCut(Q, ['B']) }),
};
```

| 使いどころ | 本編の絵の指定 | 置き方 |
| --- | --- | --- |
| 水を受ける | water の wb1、wb2、wh1、wh2 | wb1 の波紋を地面に寝かせて時間差で3枚。wb2 の水柱、敵、wh1 の前波、wh2 の飛沫の順 |
| 氷の一撃 | ice の ib0、ib2、ih1、is0〜3 | 奥の柱を足下から伸ばす。敵に足から凍った色を重ね、手前の冠は低く。割れ目と破片は下の ball |
| 回復 | foe の x-riseG、x-plus、light の yb1、yh3 | 受け手の胸から足へ、次に仲間へ。水と金の輪の高さをずらし、顔を空ける |
| 花と風 | floriel の ribbon、ring、gust1、gust2、leaf9、leaf11 | 手や茎が動いてから飛ばす。手前は速く、奥は小さく。風の向きを飛ぶ向きとそろえる |

使うシート名を `sheets` に足します。呼び出しは `K.sp('water', 'wb2', x, y, 長辺, 角度, 濃さ, 'source-over')`。位置は絵の中心、角度はラジアンです。水や氷の色は通常合成で残し、光にだけ `'lighter'` を使います。使わない絵は先読みから外します。描画中にフィルターは使いません。

## 2　手から始めて、目で追えるものを一つ決める

d25 の場面内時刻は、1700で顔の二分割、2420で弟子の手、3060で波に乗る敵、3670で先生の手、4180で凍る足、4470で一撃、5360でしずくが戻り始めます。技名と発見の札を挟むため、動画ファイル先頭からの時刻とは違います。

```js
// draw(raw,t) の中。K.W と K.H を使う場合は、同じ座標で体も効果も描く。
const K = beatQuestStageKit(raw), {g, W, H, wide, seg, out, cl} = K;
const C = beatQuestCutKit(K, t, ['I','B']), P = beatQuestPowerKit(K);
C.cover('bgI', 1.3, 0, 0);
g.save();
const z = 1 + .32 * out(seg(t, 4180, 4420));
g.translate(W * (wide ? .42 : .5), H * .55);
g.rotate(-.06);
g.scale(z, z);
g.translate(-x, -y); // x, y は寄りたい手先や当たる点
// ここで手・敵・手前の飛沫を描く。数字や台詞はこの中に入れない。
g.restore();
```

背景を描いてから寄ります。縦は左右をただ切り落とすと手元や敵が外れます。d45 ではカメラと攻撃の向きの両方を変え、上から受けて上へ返しています。d25 の `cut.open` の例では、名乗りが終わった時刻を引いてから `beatQuestCutKit` に渡しています。

## 3　当たりを音と合わせて止める

下は上のカメラの中で呼ぶ例です。暗くするのは放つ直前。敵が光に浮くように、背面の光、体、破片の順で描きます。

```js
const ms = t - 4470;
const k = out(cl(P.after(ms) / 246));
P.hush(ms + 135, .69, '#050731', 220, 441);
P.quake(ms, .069);
P.flare(x, y, ms, { c: 'B', r: .95 });
K.limp(K.A.foe, x, foot - h * .34 * k, h, { rot: .34 + .24 * k });
if (ms >= 0) P.ball(x, y, h * .58, ms, { an: -1.62, gy: foot });
```

`P.after(ms)` は命中後80ミリ秒まで0です。毎秒30コマで2〜3コマ。押し出す量も回転もこの時刻から計算します。画面全体の時計や音は止めません。連撃では強い揺れと破片を最後に残し、小さな当たりの間に敵の顔をもう一度見せます。最後は二体に引き、何を守ったか、誰に力が戻ったかを残します。

## 4　提出前に見る所

d08 と横に並べ、顔の大きさ、命中時の面積、当たった後の敵の移動を見ます。横844×390と縦390×844の両方で技名・数字・手・武器を確認し、最も曲がる瞬間の肩や付け根を5倍で見ます。実機の速さと、手元で1コマずつ書き出す動画の速さは別に記録します。
