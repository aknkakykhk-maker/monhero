# D束・スネグーラチカ／ウンディーネの既存体を再利用

**二重作成しない。** 窓口の指示どおり、既にコーデックスが作った枝 `claude/codex-bq-combo-prep-4-20261226` の指定された先端 `82fcf0918fa39a516f1f828fd51fc14dc4082381` から、2つのファイルのみ原文をそのまま取得した。コピー後に `git hash-object` で照合、両方とも元のblobと完全一致。

| ファイル | blob |
| --- | --- |
| [39-beat-quest-combo-rig-undine.jsx](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/monster-hero/src/parts/39-beat-quest-combo-rig-undine.jsx) | da0177e927038133fcc587523f555f128c3e1b59 |
| [39-beat-quest-combo-rig-snegurochka.jsx](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/monster-hero/src/parts/39-beat-quest-combo-rig-snegurochka.jsx) | fe411755bd7dbccca0155ae79cb5875015ba91c3 |

**正本の確認**：main の `monster-hero/data/images/images-ally.js` で実際に使う絵はスネグーラチカが小文字の `images/monsters/snegurochka.png`、ウンディーネが `images/monsters/undine.PNG`。両方とも指定枝とmainのblob、および手元の絵が一致（スネグーラチカ f1d00764459d5b74b68e3b6aca5463e7c5edc5bc、ウンディーネ 4f7fbb272549a523dc018c511d769d651c512eb3）。大文字の別絵 `SNEGUROCHKA.PNG` をこの座標へ置き換えない。

## 使用方法・依存

- `rig-undine.jsx` 側に、両者で共有する `beatQuestWaterParts`・`beatQuestWaterPose` と `BEAT_QUEST_RIG_UNDINE` がある。 `rig-snegurochka.jsx` は `BEAT_QUEST_RIG_SNEGUROCHKA` の座標定義だけ。**2ファイルをセットで、場面ファイルより先に登録。** mainの共通ステージは変更不要。
- 検索でmainに同名の共有体・関数定義がまだ無いことを確認。既存の `monsterArtScaleOf`（15-dye-and-art.jsx）、 `beatQuestMonImg`（39-beat-quest-battle.jsx）がある。Blob URLのゲーム用の絵を正本の座標へ戻す時に呼ぶ。 `art.im` は本物のHTMLImageElementが前提（Canvas単体をそのまま渡さない）。
- 事前準備：`warm: (_,A)=> A.team.flatMap(q=> q.art && q.sp==='Snegurochka' ? [()=>beatQuestWaterParts(q.art.im,BEAT_QUEST_RIG_SNEGUROCHKA)] : [])`。ウンディーネの場合は種族と定数を替える。
- 描画：`const [L,R]=beatQuestWaterPose(g,art,BEAT_QUEST_RIG_SNEGUROCHKA,x,foot,h,{arms:[0.43,-0.28],rot:0,tail:0.12,fin:0.14});`。同じ方法でウンディーネ。返り値は画面左右の指先の場面座標。腕の角度はラジアン、尾とひれは腰から段階的に曲がる。この2ファイルにはCanvasのfilter指定がない。
- 既存の検証で使った程度の動きから始め、無理な回転・伸ばしをさせない。関節が露出するほど大きな角度は要再点検。キャラが欠けたときの返り値の座標は仮のものなので、何もない所から技を出さないよう場面側で `art` を確認する。

## 既存の5倍証拠（今回の再検査範囲）
- [d25 水の手ほどき・README](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d25/README.md) と [5倍画像](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d25/joints-5x.png)。画像blob 3038ba8c4fcd0f47dda8e9e27f21a7f62754148e を自分で開いた。両者の肩、首、手、腰、ひれの該当箇所を目視。大きな空隙は無いが袖と肩の色の境・尾の曲がり目の細かい段差は既存READMEにも明記あり。
- [d59 雪だるまカカシ・README](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d59/README.md) と [5倍画像](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d59/joints-5x.png)。画像blob 65cde6ee5323abeb9a94b140de7368a92b58ce27 を自分で開いた。スネグーラチカの肩と髪、腰、曲げたひれの画素を確認。尾の輪郭に薄い小さな段差は見える。
- D束の決め絵d24/d42は別の場面。**既存体を再利用できることと新しい場面で検査に合格することは別。** 既存の証拠を使うが、該当場面の肩・袖・腰・尾・ひれ・手元は動画制作解禁後に必ず5倍確認する。現時点は元体と出所、コード依存の確認のみ。d24/d42の動画・実機・d08比較・全染色は未確認。

Git登録・コミット・公開と共通部品変更は行っていない。

補足：今回のコードそのものも、ネットワークを切ったローカルChromiumで原本PNGを直接読ませ、各3姿勢（通常／腕を上げる／差し出す）、横844×390・高さ260の描画を行った。6件とも例外なし、指先の座標は有限、透明でない外接箱は画面内（ウンディーネ最大 x358..503, y90..361、スネグーラチカ最大 x359..501, y90..353）。実ゲームの染色Blob入力では既存のprep4の証拠を参照、新しい場面での検証は未実施のまま。
