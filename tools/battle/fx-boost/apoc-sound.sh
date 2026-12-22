#!/bin/sh
# アポカリプスの新しい音。今ある効果音を重ねるだけ(新しい録音・生成なし)。いまの音は上書きしない。 sh apoc-sound.sh
#   はじめの吸いこみ → 咆哮・ため → 無音(3.56〜3.78秒) → 発射 → 光線が太くなる(4.48) → 爆発とひび(4.90) → 割れる(5.12)
cd "$(dirname "$0")/../../.." || exit 1; A=monster-hero/audio
ffmpeg -v error -y -i $A/se-awakened-moo-apocalypse.mp3 -i $A/se-raid-whoosh.mp3 -i $A/se-raid-charge.mp3 -i $A/se-ms-big-boom.mp3 -i $A/se-bt-thunder.mp3 -i $A/se-raid-boom-big.mp3 -i $A/se-raid-ice.mp3 -i $A/se-bt-dark-hit.mp3 -filter_complex "
[0:a]asplit[m1][m2];[m1]atrim=0:3.18,afade=t=out:st=3.10:d=0.08,adelay=380:all=1,volume=1.25[a];[m2]atrim=start=3.28,asetpts=PTS-STARTPTS,adelay=3760:all=1,volume=1.1[b];
[1:a]atrim=0:0.6,areverse,volume=0.8[c];[2:a]atrim=0:1.4,afade=t=in:d=0.5,afade=t=out:st=1.05:d=0.09,atrim=0:1.14,adelay=2420:all=1,volume=0.75[d];
[3:a]adelay=3780:all=1,volume=0.9[e];[4:a]adelay=4480:all=1,volume=0.8[f];[7:a]asplit[h1][h2];[h1]adelay=4480:all=1,volume=0.7[g];[5:a]adelay=4900:all=1,volume=1[h];[h2]adelay=4900:all=1,volume=0.6[i];[6:a]adelay=5110:all=1,volume=0.9[j];
aevalsrc=sin(2*PI*(40*t+5*(1-exp(-16*t))))*exp(-6*t)*0.9:d=0.6:s=44100,adelay=3780:all=1[k];aevalsrc=sin(2*PI*(36*t+5*(1-exp(-16*t))))*exp(-5*t)*0.9:d=0.7:s=44100,adelay=4900:all=1[l];
[a][b][c][d][e][f][g][h][i][j][k][l]amix=inputs=12:normalize=0,atrim=0:7.6,afade=t=out:st=6.6:d=1,alimiter=limit=0.85:level=disabled" -ac 2 -ar 44100 -b:a 128k tools/battle/fx-boost/apoc/se-apocalypse.mp3
