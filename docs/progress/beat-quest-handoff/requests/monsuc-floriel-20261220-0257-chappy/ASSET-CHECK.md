# 大会技の素材照合（実ファイル）

基準 main: `809bc13aea0e25fad5014f059ca741c8bcdaad21`。いずれも元ファイルとGit blob SHA一致。既存画像・音源を書き換えていません。

|演出枠|4コマ（公式シート）|SE（秒）|
|---|---|---:|
|n0|floriel-skill-n0.webp (768×192, RGBA)|1.515|
|n1|floriel-skill-n1.webp (896×224, RGBA)|1.750|
|n2|floriel-skill-n2.webp (896×224, RGBA)|1.515|
|n3|floriel-skill-n3.webp (896×224, RGBA)|1.959|
|n4|floriel-skill-n4.webp (768×192, RGBA)|1.907|
|n5|floriel-skill-n5.webp (896×224, RGBA)|1.907|
|n6|floriel-skill-n6.webp (896×224, RGBA)|1.959|
|n7|floriel-skill-n7.webp (896×224, RGBA)|2.011|
|n8|floriel-skill-n8.webp (768×192, RGBA)|1.332|
|u0|floriel-skill-u0.webp (896×224, RGBA)|1.567|
|u1|floriel-skill-u1.webp (896×224, RGBA)|1.855|
|u2|floriel-skill-u2.webp (896×224, RGBA)|1.855|
|u3|floriel-skill-u3.webp (896×224, RGBA)|1.855|
|u4|floriel-skill-u4.webp (768×192, RGBA)|1.855|
|u5|floriel-u6.webp (768×192, RGBA)|1.907|
|u6|floriel-skill-u6.webp (896×224, RGBA)|1.855|
|u7|floriel-skill-u7.webp (896×224, RGBA)|1.855|
|u8|floriel-skill-u8.webp (896×224, RGBA)|2.011|

画像はRGBAの4コマ（縦横比4:1、各コマのアルファに非透明画素あり）を確認。18本すべてをffmpegで終端までPCMへデコード（エラー0）。音量・消音は大会の前景SEバスを利用し、専用の発音源となる18本のキーとパスを出力で照合。

