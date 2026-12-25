#!/usr/bin/env python3
"""写し(snap.sh)の演奏だけ、叩き終わった後も空の道が流れ続けるようにする(kurabe.py の案2の上側に使う): python3 nagaku.py <写し>
ゲームの部品とまとめた方(読まれるのはこちら)の両方を直す。写しは作業ツリーと同じ実体を指すので、必ず別の実体に写してから書く。
この写しでは演奏が自分では終わらない(技の場面も出ない)。SEC で長さを切り、技の場面は、ふつうの写しで撮った方を使う(12/26)。"""
import os, re, shutil, sys
for f in ('game/30-rhythm-play.js', 'game-system.compiled.js'):
    p = f'{sys.argv[1]}/monster-hero/{f}'; shutil.copy(p, p + '.x'); os.replace(p + '.x', p); t = open(p).read()
    t, n = re.subn(r'if\s*\(songTimeMs\s*>=\s*playEndTimeMs\s*\|\|\s*run\.audio\.ended\(\)\)', 'if (songTimeMs >= playEndTimeMs + 60000)', t); assert n == 1, f'{f}: 演奏の終わりの行が {n} 個'; open(p, 'w').write(t)
print('演奏が閉じない写しにした')
