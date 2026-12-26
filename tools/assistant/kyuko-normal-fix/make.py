#!/usr/bin/env python3
"""きゅうこ(ふだんの服)の全身画の傷を、8つの表情で直す(助手部ナカヨシくん2・2026-12-26・台帳 r1223-910 / 911)
  python3 tools/assistant/kyuko-normal-fix/make.py 出力フォルダ [表情 …]
元の絵は tools/art-sources/assistants/kyuko/normal/original/(WebP にする前の PNG。透け方はいまの WebP と同じ)。
要る物: pip install numpy scipy scikit-image opencv-python-headless pillow
"""
import os,sys
from concurrent.futures import ProcessPoolExecutor
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
import spec
from ops import K
from unwhite import suspects
from PIL import Image
SRC=os.path.join(H,'..','..','art-sources','assistants','kyuko','normal','original')
ALL='normal happy wink surprise troubled angry crying excited'.split()
def one(a):
    out,n=a;s=K(Image.open(f'{SRC}/kyuko__{n}.png'));getattr(spec,n)(s);s.done().save(f'{out}/kyuko__{n}.png');return n,suspects(s.new)
if __name__=='__main__':
    out=sys.argv[1];os.makedirs(out,exist_ok=True)
    with ProcessPoolExecutor(4) as p:
        for n,q in p.map(one,[(out,n) for n in (sys.argv[2:] or ALL)]):print(n,'白が外に触れている所(目で見る候補):',q)
