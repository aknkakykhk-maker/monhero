# 歌の判定と音量

## 採用した10曲

事件簿と同じ UVR-MDX-NET-Voc_FT でゲーム内音源29曲を測定した。8か所の最大が0.05以下の18曲から候補を絞り、17曲を重ねた窓で連続測定。さらに6曲が基準を超えた。両方を通った11曲のうち10曲を選んだ。似た雰囲気の強化用の候補を1曲外した。

数値は、声として分離された成分の実効値を元の実効値で割った比率。歌が入っている確率や歌の長さを表す値ではない。楽器が声として分かれる場合もあるため、基準を超えた候補は歌と断定せずに外した。拍手や歓声など台本上の音は曲と分けて扱う。

| 曲 | 役割 | 8点平均 | 8点最大 | 連続最大 | 窓数 | 原曲 LUFS | 原曲 dBTP | 提案の段落数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| プロフィールテーマ | 気遣いといつもの暮らし | 0.351% | 0.709% | 0.709% | 19 | -19.4 | -6.5 | 704 |
| 強化テーマ | 仲間の軽口と準備 | 0.241% | 0.555% | 0.478% | 13 | -14.5 | -1.9 | 666 |
| Erfolg（ピアノ ver.） | 約束、迷い、記憶 | 0.461% | 1.795% | 1.795% | 32 | -16.0 | -2.1 | 446 |
| HOMEテーマ | 雪玉、出迎えと乾杯 | 0.326% | 0.673% | 0.462% | 13 | -18.3 | -6.6 | 415 |
| 呪われた騎士の時計仕掛け -Another- | 研究所の警戒と捜索 | 0.456% | 1.182% | 3.167% | 79 | -14.1 | -1.4 | 220 |
| Snowfall | 練習・本番・花の輪 | 0.160% | 0.198% | 0.198% | 10 | -14.8 | -1.5 | 181 |
| 戦場の疾風 | 本当の危険、仲間の反撃 | 1.076% | 3.114% | 2.141% | 40 | -14.4 | -3.0 | 170 |
| バトルテーマ | 仲間同士の練習試合 | 0.472% | 1.187% | 0.677% | 13 | -17.3 | -5.9 | 89 |
| Sparkling Pink Overture | ステージのダンス | 0.281% | 0.400% | 0.984% | 26 | -14.0 | -2.9 | 50 |
| 魔窟の旋律 | 最後の一騎 | 0.617% | 1.666% | 2.335% | 30 | -14.4 | -3.3 | 40 |

曲なしは454段落から1,301段落へ。うち1,248段落は新しい効果音も鳴らさない。8か所では前の曲を1.2秒かけて小さくする。数は各段落で要求する音を数えたもので、フェード中の残り時間は含めない。

## 現行のうち今回外した曲

| 曲 | 現行の段落数 | 8点最大 | 原曲 LUFS | 原曲 dBTP |
| --- | --- | --- | --- | --- |
| Battle #5 | 40 | 77.493% | -14.0 | -2.1 |
| Dear Santa | 2772 | 73.093% | -14.0 | -3.1 |
| winter fall | 103 | 95.580% | -14.0 | -2.3 |
| プロ戦闘BGM 2 | 98 | 39.787% | -13.3 | -1.8 |

## 8点の間で大きな反応が出た候補

| 曲 | 8点最大 | 連続最大 | 反応が最大の窓の開始秒 |
| --- | --- | --- | --- |
| Close To Your Heart -BGM- | 0.709% | 9.541% | 29.5265 |
| 鋼鉄の亡霊 -Another- | 3.130% | 9.767% | 167.317 |
| ボステーマ | 0.374% | 7.312% | 9.8422 |
| デュラハンテーマ | 2.343% | 21.782% | 68.8952 |
| モンヒロサクセス ホーム | 4.565% | 14.269% | 73.8163 |
| マーケットテーマ | 3.501% | 28.934% | 63.9741 |

## 測り方と再確認

- 44,100 Hzのステレオに復号し、261,120サンプル（約5.92秒）ずつ切り出す。両端0.5秒ずつを除いた同じ区間で、分離音にモデルの補正1.021を掛けて比率を出した。初回は開始位置を両端込みで8等間隔。追加測定では区間に隙間が出ないよう1秒ずつ重ね、最後の窓も曲の末尾に合わせた。曲全体の最初と最後の各0.5秒は連続測定の対象外。
- 重みは [UVR-MDX-NET-Voc_FT.onnx](https://github.com/TRvlvr/model_repo/releases/download/all_public_uvr_models/UVR-MDX-NET-Voc_FT.onnx)。SHA-256 は `534b2070fcc7df514b13ef660dc8cbb328679c2374d04354a5c42bb14ecce111`。ONNX Runtime 1.23.2 のCPU版、NumPy、SciPy、ffmpegを使用。モデル本体は同梱していない。
- [測定用のスクリプト](voice.py) と [29曲の測定値](data/audio.json) を添えた。tracks の各IDで 8 が初回、sweep が連続測定、probes が区間別の値。曲と効果音のSHA-256も収録。音量はffmpegの ebur128 で測定し、原音を変えずに試聴版だけを調整した。
- 次は音源を含むリポジトリのルートからの例。変数 `kit` にこの資料フォルダー、`model` に取得した重みのパスを指定し、出力先は別の検査用フォルダーにする。

```bash
tracks="original_profile original_prep melo_erfolg_piano original_home melo_dullahan_clockwork_alt nv_snowfall senjou_no_shippuu original_battle melo_sparkling_pink_overture makutsu_no_senritsu"
python3 "$kit/voice.py" --model "$model" --game monster-hero --out check-audio-eight $tracks
python3 "$kit/voice.py" --model "$model" --game monster-hero --full --out check-audio-all $tracks
```

## 事件簿の手本

- [event-xmas-2026/NOVEL-BGM-R1126-093.md](https://github.com/aknkakykhk-maker/monhero/blob/ddbcdeab983c50a1f3bc2f3bf02b7af921a48c15/docs/progress/event-xmas-2026/NOVEL-BGM-R1126-093.md)
- [event-xmas-2026/NOVEL-SE-R1126-093-2.md](https://github.com/aknkakykhk-maker/monhero/blob/ddbcdeab983c50a1f3bc2f3bf02b7af921a48c15/docs/progress/event-xmas-2026/NOVEL-SE-R1126-093-2.md)
- [event-xmas-2026/HEAVY-SE-R1126-115-13.md](https://github.com/aknkakykhk-maker/monhero/blob/ddbcdeab983c50a1f3bc2f3bf02b7af921a48c15/docs/progress/event-xmas-2026/HEAVY-SE-R1126-115-13.md)
- [event-xmas-2026/SOUND-LEFTOVER.md](https://github.com/aknkakykhk-maker/monhero/blob/ddbcdeab983c50a1f3bc2f3bf02b7af921a48c15/docs/progress/event-xmas-2026/SOUND-LEFTOVER.md)
- [xmas-novel-sound-2026-12-05/README.md](https://github.com/aknkakykhk-maker/monhero/blob/ddbcdeab983c50a1f3bc2f3bf02b7af921a48c15/docs/progress/xmas-novel-sound-2026-12-05/README.md)
